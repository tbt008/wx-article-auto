package com.wechat.publisher.adapter.cache;

import java.time.Duration;
import java.util.Optional;

/**
 * 登录 token 缓存端口。业务层只关心“当前用户最新 token”，不依赖 Redis 客户端细节。
 */
public interface AuthTokenCache {

    /**
     * 保存用户当前有效 token，后续登录会覆盖旧 token。
     *
     * @param userId 用户 ID
     * @param token JWT 字符串
     * @param ttl 过期时间
     */
    void save(Long userId, String token, Duration ttl);

    /**
     * 读取用户当前有效 token。
     *
     * @param userId 用户 ID
     * @return 缓存中的 token
     */
    Optional<String> get(Long userId);

    /**
     * 删除用户当前 token，用于登出或重置登录态。
     *
     * @param userId 用户 ID
     */
    void delete(Long userId);
}
