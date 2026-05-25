package com.wechat.publisher.trigger.http.resp;

/**
 * 运营台提供给浏览器插件使用的样式学习密钥。
 */
public record StyleLearningKeyResponse(
        Long userId,
        String apiKey
) {
}
