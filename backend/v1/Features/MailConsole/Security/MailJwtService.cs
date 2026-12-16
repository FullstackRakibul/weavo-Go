// ============================================================
//  MailJwtService.cs  —  creates and checks the mail JWT
//  HS256, signed with the PROFILE's issuer and JWT secret.
//    Header : alg = HS256, typ = JWT, kid = profile name
//    Claims : iss, aud = "mail-api", sub = client ID, profile,
//             sid, iat, exp, jti
//
//  Checking is done in two steps, so that "expired" is only
//  said about a token that is otherwise genuine:
//    1. ReadHeader  — kid and alg, read WITHOUT trusting them.
//                     The caller looks up exactly one profile by
//                     kid. Keys of other profiles are never tried.
//    2. Validate    — signature (HS256 only, that profile's key),
//                     issuer and audience. Lifetime is checked
//                     only after these pass: a bad signature is
//                     jwt_invalid even when the token is expired.
//  Inbound claim mapping is off: "sub" stays "sub" (it would
//  otherwise become the long NameIdentifier claim type).
//  Changing a profile's secret or issuer invalidates its JWTs at
//  once, because each check uses the current values.
// ============================================================

using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Calcifer.Api.Features.MailConsole.Security
{
	/// <summary>The claims of a checked mail JWT.</summary>
	public record MailJwtClaims(string Subject, string Profile, string SessionId, DateTime ExpiresAt);

	public enum MailJwtOutcome
	{
		Valid,
		Invalid,
		Expired
	}

	/// <summary>Result of Validate. Reason is for the response message; it never contains the token.</summary>
	public record MailJwtCheck(MailJwtOutcome Outcome, string Reason, MailJwtClaims? Claims = null)
	{
		public static MailJwtCheck Invalid(string reason) => new(MailJwtOutcome.Invalid, reason);
	}

	/// <summary>Unverified header of a JWT: only used to pick the profile.</summary>
	public record MailJwtHeader(string? KeyId, string? Algorithm);

	public sealed class MailJwtService
	{
		public const string Audience = "mail-api";
		public const string Algorithm = SecurityAlgorithms.HmacSha256; // "HS256"
		public static readonly TimeSpan ClockSkew = TimeSpan.FromSeconds(30);

		private const string ProfileClaim = "profile";
		private const string SessionClaim = "sid";

		// One handler for the app. MapInboundClaims = false keeps "sub", "sid" and
		// "profile" under their own names. No default times: iat and exp are set below.
		private readonly JsonWebTokenHandler _handler = new()
		{
			MapInboundClaims = false,
			SetDefaultTimesOnTokenCreation = false
		};

		/// <summary>Creates a signed JWT. issuedAt and expiresAt must be whole seconds (UTC).</summary>
		public string Create(string profileName, string issuer, string jwtSecret,
			string clientId, string sessionId, DateTime issuedAt, DateTime expiresAt)
		{
			var descriptor = new SecurityTokenDescriptor
			{
				Issuer = issuer,
				Audience = Audience,
				IssuedAt = issuedAt,
				Expires = expiresAt,
				SigningCredentials = new SigningCredentials(KeyFor(profileName, jwtSecret), Algorithm),
				Claims = new Dictionary<string, object>
				{
					[JwtRegisteredClaimNames.Sub] = clientId,
					[ProfileClaim] = profileName,
					[SessionClaim] = sessionId,
					[JwtRegisteredClaimNames.Jti] = Guid.NewGuid().ToString("N")
				}
			};

			return _handler.CreateToken(descriptor);
		}

		/// <summary>
		/// Reads kid and alg without checking anything. Null when the value is not a
		/// signed JWT (malformed, or encrypted).
		/// </summary>
		public MailJwtHeader? ReadHeader(string? jwt)
		{
			if (string.IsNullOrWhiteSpace(jwt) || !_handler.CanReadToken(jwt))
				return null;

			try
			{
				var token = _handler.ReadJsonWebToken(jwt);
				if (token.IsEncrypted)
					return null;

				return new MailJwtHeader(
					string.IsNullOrEmpty(token.Kid) ? null : token.Kid,
					string.IsNullOrEmpty(token.Alg) ? null : token.Alg);
			}
			catch (Exception ex) when (ex is ArgumentException or SecurityTokenException)
			{
				return null;
			}
		}

		/// <summary>
		/// Checks a JWT against ONE profile (the one its kid named).
		/// Signature, algorithm, issuer and audience first; lifetime after.
		/// </summary>
		public async Task<MailJwtCheck> ValidateAsync(string jwt, string profileName, string issuer, string jwtSecret, DateTime now)
		{
			var parameters = new TokenValidationParameters
			{
				// Exactly this profile's key; TryAllIssuerSigningKeys stays off.
				IssuerSigningKey = KeyFor(profileName, jwtSecret),
				ValidateIssuerSigningKey = true,
				TryAllIssuerSigningKeys = false,
				RequireSignedTokens = true,
				ValidAlgorithms = [Algorithm],

				ValidateIssuer = true,
				ValidIssuer = issuer,
				ValidateAudience = true,
				ValidAudience = Audience,

				// Step 2 below; see the file header.
				ValidateLifetime = false,
				RequireExpirationTime = true,
				ClockSkew = ClockSkew,

				// Keep claim names as written (no "sub" → NameIdentifier).
				NameClaimType = JwtRegisteredClaimNames.Sub
			};

			var result = await _handler.ValidateTokenAsync(jwt, parameters);
			if (!result.IsValid || result.SecurityToken is not JsonWebToken token)
				return MailJwtCheck.Invalid(ReasonFor(result.Exception));

			// Step 2: lifetime, only for a genuine token.
			if (!token.TryGetPayloadValue<long>(JwtRegisteredClaimNames.Exp, out var exp))
				return MailJwtCheck.Invalid("The JWT has no expiry.");

			var expiresAt = DateTime.UnixEpoch.AddSeconds(exp);
			if (now > expiresAt + ClockSkew)
				return new MailJwtCheck(MailJwtOutcome.Expired, "The JWT has expired. Start a new session.");

			if (token.TryGetPayloadValue<long>(JwtRegisteredClaimNames.Iat, out var iat)
				&& DateTime.UnixEpoch.AddSeconds(iat) > now + ClockSkew)
				return MailJwtCheck.Invalid("The JWT was issued in the future.");

			var subject = Claim(token, JwtRegisteredClaimNames.Sub);
			var profile = Claim(token, ProfileClaim);
			var sessionId = Claim(token, SessionClaim);
			if (subject == null || profile == null || sessionId == null)
				return MailJwtCheck.Invalid("The JWT is missing the sub, profile or sid claim.");

			// kid picked the key; the signed profile claim must name the same profile.
			if (!string.Equals(profile, profileName, StringComparison.Ordinal))
				return MailJwtCheck.Invalid("The JWT's profile claim does not match its kid.");

			return new MailJwtCheck(MailJwtOutcome.Valid, "Valid.",
				new MailJwtClaims(subject, profile, sessionId, expiresAt));
		}

		private static SymmetricSecurityKey KeyFor(string profileName, string jwtSecret)
			=> new(Encoding.UTF8.GetBytes(jwtSecret)) { KeyId = profileName };

		private static string? Claim(JsonWebToken token, string name)
			=> token.TryGetPayloadValue<string>(name, out var value) && !string.IsNullOrEmpty(value) ? value : null;

		// Short, fixed reasons. The library's own messages are not returned.
		private static string ReasonFor(Exception? ex) => ex switch
		{
			SecurityTokenInvalidAlgorithmException => "The JWT must be signed with HS256.",
			SecurityTokenInvalidSignatureException => "The JWT signature is not valid.", // includes key not found
			SecurityTokenInvalidIssuerException => "The JWT issuer does not match the profile.",
			SecurityTokenInvalidAudienceException => "The JWT audience must be mail-api.",
			_ => "The JWT is not valid."
		};
	}
}
