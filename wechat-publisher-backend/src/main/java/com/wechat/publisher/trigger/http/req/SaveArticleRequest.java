package com.wechat.publisher.trigger.http.req;

/**
 * 保存文章请求。文章正文以 Markdown 存储，发布时再套排版模板渲染。
 */
public record SaveArticleRequest(
        String id,
        String userId,
        String title,
        String digest,
        String markdown,
        String cover,
        String status,
        String author,
        String templateId,
        String accountId,
        String sourceUrl,
        String styleTemplateId
) {
}
