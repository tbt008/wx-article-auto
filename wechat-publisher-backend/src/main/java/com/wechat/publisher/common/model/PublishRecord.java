package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 草稿发布记录，用于追踪本地 skill 或网页触发的每次发布结果。
 */
public record PublishRecord(
        String id,
        Long userId,
        String articleId,
        String title,
        String accountId,
        String templateId,
        String status,
        String draftMediaId,
        String message,
        Instant createdAt
) {
}
