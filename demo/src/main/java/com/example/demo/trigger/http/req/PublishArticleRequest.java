package com.example.demo.trigger.http.req;

/**
 * 发布文章库文章到公众号草稿箱的请求。
 */
public record PublishArticleRequest(
        String accountId,
        String templateId,
        String thumbMediaId
) {
}
