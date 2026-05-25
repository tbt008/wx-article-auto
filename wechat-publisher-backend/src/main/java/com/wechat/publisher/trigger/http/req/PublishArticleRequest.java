package com.wechat.publisher.trigger.http.req;

/**
 * 发布文章库文章到公众号草稿箱的请求。
 */
public record PublishArticleRequest(
        String userId,
        String accountId,
        String templateId,
        String thumbMediaId,
        String contentHtml
) {
}
