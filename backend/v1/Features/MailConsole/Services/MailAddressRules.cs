// ============================================================
//  MailAddressRules.cs  —  which addresses sp_send_dbmail can take
//  sp_send_dbmail takes each address list as ONE varchar(max),
//  separated by ';'. So an address must be plain ASCII and must
//  not contain ';', ',', spaces or line breaks. Used for profile
//  AlwaysBcc now and for to / cc / bcc when sending.
// ============================================================

using System.Text.RegularExpressions;

namespace Calcifer.Api.Features.MailConsole.Services
{
	public static partial class MailAddressRules
	{
		public const int MaxAddressLength = 254;

		// Local part: RFC 5322 "atext" without ',' and ';' (neither is in atext) and dots
		// between atoms. Domain: LDH labels with at least one dot. ASCII only.
		[GeneratedRegex(
			@"^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$",
			RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 200)]
		private static partial Regex AddressPattern();

		public static bool IsValid(string? address)
			=> !string.IsNullOrEmpty(address)
			&& address.Length <= MaxAddressLength
			&& AddressPattern().IsMatch(address);

		/// <summary>Splits a typed list on ';', ',' and whitespace; drops empty parts.</summary>
		public static List<string> SplitList(string? text)
			=> string.IsNullOrWhiteSpace(text)
				? []
				: text.Split([';', ',', ' ', '\t', '\r', '\n'], StringSplitOptions.RemoveEmptyEntries).ToList();

		/// <summary>The addresses in the list that are not valid.</summary>
		public static List<string> Invalid(IEnumerable<string> addresses)
			=> addresses.Where(a => !IsValid(a)).ToList();

		/// <summary>Joins addresses the way sp_send_dbmail expects; null for none.</summary>
		public static string? Join(IEnumerable<string> addresses)
		{
			var list = addresses.ToList();
			return list.Count == 0 ? null : string.Join(';', list);
		}
	}
}
