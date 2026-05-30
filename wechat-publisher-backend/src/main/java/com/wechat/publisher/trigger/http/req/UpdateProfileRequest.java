package com.wechat.publisher.trigger.http.req;

/**
 * 个人资料更新请求。
 *
 * @param displayName 展示名称
 * @param password 新密码，可为空
 */
public record UpdateProfileRequest(String displayName, String password) {
}
