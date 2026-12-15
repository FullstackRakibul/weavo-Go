// ============================================================
//  CacheService.cs
//  One cache API for services. Backed by IDistributedCache, which is
//  Redis or in-memory depending on CacheSettings:Provider — services
//  never know which one is in use.
//
//  Usage in a service:
//    var dto = await _cache.GetOrCreateAsync($"employee:{id}",
//                  () => LoadEmployeeAsync(id), ct: ct);
//    await _cache.RemoveAsync($"employee:{id}");   // after update/delete
// ============================================================

using System.Text.Json;
using Calcifer.Api.Helper.LogWriter;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Options;

namespace Calcifer.Api.Helper.Caching
{
	public interface ICacheService
	{
		Task<T?> GetAsync<T>(string key, CancellationToken ct = default);
		Task SetAsync<T>(string key, T value, TimeSpan? expiration = null, CancellationToken ct = default);

		/// <summary>Return the cached value, or run factory, cache its non-null result and return it.</summary>
		Task<T?> GetOrCreateAsync<T>(string key, Func<Task<T?>> factory, TimeSpan? expiration = null, CancellationToken ct = default);

		Task RemoveAsync(string key, CancellationToken ct = default);
	}

	public class CacheService : ICacheService
	{
		private readonly IDistributedCache _cache;
		private readonly CacheSettings _settings;
		private readonly ILogWriter _logger;

		public CacheService(IDistributedCache cache, IOptions<CacheSettings> settings, ILogWriter logger)
		{
			_cache = cache;
			_settings = settings.Value;
			_logger = logger;
		}

		public async Task<T?> GetAsync<T>(string key, CancellationToken ct = default)
		{
			if (!_settings.Enabled) return default;

			try
			{
				var bytes = await _cache.GetAsync(key, ct);
				return bytes == null ? default : JsonSerializer.Deserialize<T>(bytes);
			}
			catch (Exception ex)
			{
				// Cache down (e.g. Redis unreachable) must not break the request — fall back to the source
				await _logger.LogErrorAsync($"Cache read failed for key '{key}'", ex);
				return default;
			}
		}

		public async Task SetAsync<T>(string key, T value, TimeSpan? expiration = null, CancellationToken ct = default)
		{
			if (!_settings.Enabled || value == null) return;

			try
			{
				var options = new DistributedCacheEntryOptions
				{
					AbsoluteExpirationRelativeToNow = expiration ?? ExpirationFor(key)
				};
				await _cache.SetAsync(key, JsonSerializer.SerializeToUtf8Bytes(value), options, ct);
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Cache write failed for key '{key}'", ex);
			}
		}

		public async Task<T?> GetOrCreateAsync<T>(string key, Func<Task<T?>> factory, TimeSpan? expiration = null, CancellationToken ct = default)
		{
			var cached = await GetAsync<T>(key, ct);
			if (cached != null) return cached;

			var value = await factory();
			await SetAsync(key, value, expiration, ct);
			return value;
		}

		public async Task RemoveAsync(string key, CancellationToken ct = default)
		{
			if (!_settings.Enabled) return;

			try { await _cache.RemoveAsync(key, ct); }
			catch (Exception ex) { await _logger.LogErrorAsync($"Cache remove failed for key '{key}'", ex); }
		}

		/// <summary>"employee:42" → Expirations["employee"] if configured, else the default.</summary>
		private TimeSpan ExpirationFor(string key)
		{
			var prefix = key.Split(':', 2)[0];
			var seconds = _settings.Expirations.TryGetValue(prefix, out var s) ? s : _settings.DefaultExpirationSeconds;
			return TimeSpan.FromSeconds(seconds);
		}
	}

	public static class CacheServiceExtensions
	{
		/// <summary>
		/// Registers ICacheService with Redis or in-memory storage based on CacheSettings:Provider.
		/// </summary>
		public static IServiceCollection AddCalciferCache(this IServiceCollection services, IConfiguration configuration)
		{
			var section = configuration.GetSection(CacheSettings.SectionName);
			services.Configure<CacheSettings>(section);

			var settings = section.Get<CacheSettings>() ?? new CacheSettings();

			if (settings.UseRedis)
			{
				if (string.IsNullOrWhiteSpace(settings.RedisConnectionString))
					throw new InvalidOperationException("CacheSettings:Provider is 'Redis' but CacheSettings:RedisConnectionString is empty.");

				services.AddStackExchangeRedisCache(options =>
				{
					options.Configuration = settings.RedisConnectionString;
					options.InstanceName = settings.InstanceName;
				});
			}
			else
			{
				services.AddDistributedMemoryCache();
			}

			services.AddSingleton<ICacheService, CacheService>();
			return services;
		}
	}
}
