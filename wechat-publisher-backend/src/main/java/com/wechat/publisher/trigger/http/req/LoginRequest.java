package com.wechat.publisher.trigger.http.req;

/**
 * 后台登录请求。
 */
public record LoginRequest(String email, String username, String password) {
}
