package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 公众号文章实体，作为网站文章库和 Agent 发布流程的核心对象。
 */
public record Article(
        String id,
        Long userId,
        String title,
        String digest,
        String markdown,
        String cover,
        String status,
        String author,
        String templateId,
        String accountId,
        String sourceUrl,
        String styleTemplateId,
        Instant createdAt,
        Instant updatedAt,
        Instant publishedAt
) {
}
