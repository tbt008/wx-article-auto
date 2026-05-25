package com.wechat.publisher.trigger.http.req;

/**
 * 保存公众号账号配置的请求。
 */
public record SaveAccountRequest(
        String id,
        String userId,
        String name,
        String appId,
        String appSecret,
        String author,
        String defaultThumbMediaId
) {
}
