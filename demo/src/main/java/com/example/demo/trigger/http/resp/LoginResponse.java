package com.example.demo.trigger.http.resp;

/**
 * 登录响应。MVP 使用轻量 token，后续可替换为 JWT 或 Spring Security session。
 */
public record LoginResponse(String token, String username, String displayName, String role) {
}
