namespace Calcifer.Api.Helper.Caching
{
	/// <summary>
	/// Bound from the "CacheSettings" section of appsettings.json.
	/// </summary>
	public class CacheSettings
	{
		public const string SectionName = "CacheSettings";

		/// <summary>false → every call goes straight to the source (no caching).</summary>
 		public bool Enabled { get; set; } = true;

		/// <summary>"Memory" (default, single server) or "Redis".</summary>
		public string Provider { get; set; } = "Memory";

		public string? RedisConnectionString { get; set; }

		/// <summary>Prefix for every key, so several services can share one Redis.</summary>
		public string InstanceName { get; set; } = "Calcifer:";

		public int DefaultExpirationSeconds { get; set; } = 300;

		/// <summary>
		/// Per-key-prefix TTL overrides, e.g. { "employee": 600 }
		/// applies to keys "employee:*".
		/// </summary>
		public Dictionary<string, int> Expirations { get; set; } = new();

		public bool UseRedis => Provider.Equals("Redis", StringComparison.OrdinalIgnoreCase);
	}
}
