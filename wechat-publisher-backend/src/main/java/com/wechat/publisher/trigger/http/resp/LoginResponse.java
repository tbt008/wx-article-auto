package com.wechat.publisher.trigger.http.resp;

/**
 * 登录响应。MVP 使用轻量 token，后续可替换为 JWT 或 Spring Security session。
 */
public record LoginResponse(String token, Long id, String uuid, String username, String email, String displayName, String avatarUrl, String role) {
}
