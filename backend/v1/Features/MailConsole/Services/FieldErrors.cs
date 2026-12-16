// ============================================================
//  FieldErrors.cs  —  collects 400 "validation" field errors
//  Keys are JSON paths such as "name", "data.serviceName" or
//  "[0].jwtSecret".
// ============================================================

using Calcifer.Api.Features.MailConsole.Dtos;

namespace Calcifer.Api.Features.MailConsole.Services
{
	public sealed class FieldErrors
	{
		private readonly Dictionary<string, List<string>> _errors = new(StringComparer.Ordinal);

		public bool Any => _errors.Count > 0;

		public void Add(string field, string message)
		{
			if (!_errors.TryGetValue(field, out var list))
				_errors[field] = list = [];
			list.Add(message);
		}

		public IReadOnlyDictionary<string, string[]> ToDictionary()
			=> _errors.ToDictionary(e => e.Key, e => e.Value.ToArray());

		/// <summary>The 400 validation error; the message is the first error when there is only one.</summary>
		public MailError ToError()
		{
			var message = _errors.Count == 1 && _errors.First().Value.Count == 1
				? _errors.First().Value[0]
				: "The request is not valid. See errors.";
			return MailError.Validation(ToDictionary(), message);
		}

		/// <summary>Field names only, for logs (values may hold addresses or secrets).</summary>
		public string Summary() => $"Invalid fields: {string.Join(", ", _errors.Keys)}";
	}
}
