package com.wechat.publisher.trigger.http.req;

/**
 * 发布公众号草稿的请求。网页通常传 contentHtml，本地 skill 可先传 markdown。
 */
public record PublishDraftRequest(
        String userId,
        String title,
        String markdown,
        String contentHtml,
        String digest,
        String author,
        String accountId,
        String templateId,
        String thumbMediaId,
        String contentSourceUrl
) {
}
