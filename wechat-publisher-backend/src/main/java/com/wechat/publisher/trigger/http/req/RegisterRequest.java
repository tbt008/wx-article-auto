package com.wechat.publisher.trigger.http.req;

/**
 * 用户注册请求。
 *
 * @param email 登录邮箱
 * @param username 兼容旧前端的登录用户名
 * @param password 登录密码
 * @param displayName 展示名称，可为空
 */
public record RegisterRequest(String email, String username, String password, String displayName) {
}
