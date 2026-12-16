// ============================================================
//  MailSecretHasher.cs  —  random values and salted hashes
//  Client IDs, tokens, secrets and message IDs come from
//  RandomNumberGenerator. Tokens and secrets are stored only as
//  SHA-256(salt + value) with a 16-byte random salt, and compared
//  in constant time.
// ============================================================

using System.Security.Cryptography;
using System.Text;

namespace Calcifer.Api.Features.MailConsole.Security
{
	public static class MailSecretHasher
	{
		private const string Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
		private const int SaltBytes = 16;

		public static string NewClientId() => NewValue("mc_", 10);
		public static string NewToken() => NewValue("mct_", 32);
		public static string NewSecret() => NewValue("mcs_", 40);
		public static string NewSessionId() => NewValue("mss_", 24);
		public static string NewMessageId() => NewValue("msg_", 24);

		public static string NewValue(string prefix, int length)
			=> prefix + RandomNumberGenerator.GetString(Alphabet, length);

		/// <summary>Hashes a value with a new random salt.</summary>
		public static (byte[] Hash, byte[] Salt) Hash(string value)
		{
			var salt = RandomNumberGenerator.GetBytes(SaltBytes);
			return (Compute(salt, value), salt);
		}

		/// <summary>True when value matches the stored hash and salt. Constant time.</summary>
		public static bool Verify(string? value, byte[] hash, byte[] salt)
		{
			if (string.IsNullOrEmpty(value) || hash.Length != SHA256.HashSizeInBytes || salt.Length != SaltBytes)
				return false;

			return CryptographicOperations.FixedTimeEquals(Compute(salt, value), hash);
		}

		public static string Last4(string value) => value.Length <= 4 ? value : value[^4..];

		private static byte[] Compute(byte[] salt, string value)
		{
			var valueBytes = Encoding.UTF8.GetBytes(value);
			var buffer = new byte[salt.Length + valueBytes.Length];
			salt.CopyTo(buffer, 0);
			valueBytes.CopyTo(buffer, salt.Length);

			var hash = SHA256.HashData(buffer);
			CryptographicOperations.ZeroMemory(buffer);
			return hash;
		}
	}
}
