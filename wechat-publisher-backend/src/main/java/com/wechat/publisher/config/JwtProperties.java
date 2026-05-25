package com.wechat.publisher.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT 运行时配置。secret 必须由部署环境覆盖，ttl 控制 token 与缓存过期时间。
 */
@ConfigurationProperties(prefix = "app.jwt")
public class JwtProperties {

    private String secret = "wechat-publisher-local-secret-change-me";
    private long ttlMillis = 86_400_000L;

    public String getSecret() {
        return secret;
    }

    public void setSecret(String secret) {
        this.secret = secret;
    }

    public long getTtlMillis() {
        return ttlMillis;
    }

    public void setTtlMillis(long ttlMillis) {
        this.ttlMillis = ttlMillis;
    }
}
