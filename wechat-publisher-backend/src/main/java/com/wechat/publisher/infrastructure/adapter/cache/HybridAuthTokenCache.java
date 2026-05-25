package com.wechat.publisher.infrastructure.adapter.cache;

import com.wechat.publisher.adapter.cache.AuthTokenCache;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * token 缓存实现。优先写 Redis，Redis 不可用时退化为进程内缓存，保证本地演示环境仍可登录。
 */
@Component
public class HybridAuthTokenCache implements AuthTokenCache {

    private static final String KEY_PREFIX = "wechat-publisher:auth:token:";

    private final StringRedisTemplate redisTemplate;
    private final Map<Long, LocalToken> localTokens = new ConcurrentHashMap<>();

    public HybridAuthTokenCache(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public void save(Long userId, String token, Duration ttl) {
        localTokens.put(userId, new LocalToken(token, Instant.now().plus(ttl)));
        try {
            redisTemplate.opsForValue().set(key(userId), token, ttl);
        } catch (Exception ignored) {
            // 本地开发可能没有 Redis；内存缓存承担降级登录态。
        }
    }

    @Override
    public Optional<String> get(Long userId) {
        try {
            String redisToken = redisTemplate.opsForValue().get(key(userId));
            if (redisToken != null && !redisToken.isBlank()) {
                return Optional.of(redisToken);
            }
        } catch (Exception ignored) {
            // Redis 异常时继续尝试内存缓存。
        }
        LocalToken localToken = localTokens.get(userId);
        if (localToken == null || localToken.expiresAt().isBefore(Instant.now())) {
            localTokens.remove(userId);
            return Optional.empty();
        }
        return Optional.of(localToken.token());
    }

    @Override
    public void delete(Long userId) {
        localTokens.remove(userId);
        try {
            redisTemplate.delete(key(userId));
        } catch (Exception ignored) {
            // 删除失败不影响本地缓存清理。
        }
    }

    private static String key(Long userId) {
        return KEY_PREFIX + userId;
    }

    private record LocalToken(String token, Instant expiresAt) {
    }
}
