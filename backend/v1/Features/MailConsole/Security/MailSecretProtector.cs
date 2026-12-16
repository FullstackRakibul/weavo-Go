// ============================================================
//  MailSecretProtector.cs  —  encrypts profile JWT secrets
//  A Data Protection provider used ONLY by Mail Console. The
//  global provider (used by Identity) is not touched.
//
//  Key ring (MailConsole:KeyRingPath):
//    Development  : empty → {ContentRoot}/App_Data/mail-keys
//    Other envs   : required, absolute, and outside the site folder,
//                   because publishing deletes existing files there.
//  On Windows the keys are protected with machine-level DPAPI.
//  If the key ring is lost, every profile JWT secret must be
//  entered again.
// ============================================================

using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;

namespace Calcifer.Api.Features.MailConsole.Security
{
	public sealed class MailSecretProtector
	{
		private const string ApplicationName = "Calcifer.MailConsole";
		private const string Purpose = "Calcifer.MailConsole.ProfileJwtSecret.v1";

		private readonly IDataProtector? _protector;

		/// <summary>False when the key ring cannot be used; see Problem.</summary>
		public bool Available => _protector != null;

		/// <summary>Why the key ring cannot be used. Logged at startup, never returned to callers.</summary>
		public string? Problem { get; }

		public MailSecretProtector(IOptions<MailConsoleOptions> options, IHostEnvironment environment)
		{
			var path = ResolveKeyRingPath(options.Value.KeyRingPath, environment, out var problem);
			if (path == null)
			{
				Problem = problem;
				return;
			}

			try
			{
				Directory.CreateDirectory(path);

				var provider = DataProtectionProvider.Create(new DirectoryInfo(path), builder =>
				{
					builder.SetApplicationName(ApplicationName);
					if (OperatingSystem.IsWindows())
						builder.ProtectKeysWithDpapi(protectToLocalMachine: true);
				});

				var protector = provider.CreateProtector(Purpose);

				// Fail at startup, not at the first save, if the folder or keys cannot be used.
				protector.Unprotect(protector.Protect("key-ring-check"));
				_protector = protector;
			}
			catch (Exception ex)
			{
				Problem = $"The mail key ring at '{path}' cannot be used ({ex.GetType().Name}: {ex.Message}).";
			}
		}

		public string Protect(string plainText)
			=> (_protector ?? throw new InvalidOperationException("The mail key ring is not available."))
				.Protect(plainText);

		public string Unprotect(string protectedText)
			=> (_protector ?? throw new InvalidOperationException("The mail key ring is not available."))
				.Unprotect(protectedText);

		/// <summary>
		/// Decrypts a stored profile secret. False when there is none, or when it cannot be
		/// decrypted (key ring lost or replaced): the secret must then be entered again.
		/// </summary>
		public bool TryUnprotect(string? protectedText, out string plainText)
		{
			plainText = string.Empty;
			if (_protector == null || string.IsNullOrEmpty(protectedText))
				return false;

			try
			{
				plainText = _protector.Unprotect(protectedText);
				return true;
			}
			catch (System.Security.Cryptography.CryptographicException)
			{
				return false;
			}
		}

		private static string? ResolveKeyRingPath(string configured, IHostEnvironment environment, out string? problem)
		{
			problem = null;
			var development = environment.IsDevelopment();

			if (string.IsNullOrWhiteSpace(configured))
			{
				if (development)
					return Path.Combine(environment.ContentRootPath, "App_Data", "mail-keys");

				problem = "MailConsole:KeyRingPath is required outside Development. Use a folder outside the site folder.";
				return null;
			}

			if (!Path.IsPathFullyQualified(configured))
			{
				problem = "MailConsole:KeyRingPath must be an absolute path.";
				return null;
			}

			var full = Path.GetFullPath(configured);
			if (!development && IsInside(full, environment.ContentRootPath))
			{
				problem = "MailConsole:KeyRingPath must be outside the site folder; publishing deletes files there.";
				return null;
			}

			return full;
		}

		private static bool IsInside(string path, string folder)
		{
			var root = Path.TrimEndingDirectorySeparator(Path.GetFullPath(folder));
			var candidate = Path.TrimEndingDirectorySeparator(path);

			return candidate.Equals(root, StringComparison.OrdinalIgnoreCase)
				|| candidate.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
		}
	}
}
