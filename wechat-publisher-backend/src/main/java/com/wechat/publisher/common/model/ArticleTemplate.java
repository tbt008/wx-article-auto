package com.wechat.publisher.common.model;

import java.time.Instant;
import java.util.Map;

/**
 * wechat-theme-editor模板，保存前端当前主题与排版设置的 JSON 结构。
 */
public record ArticleTemplate(
        String id,
        Long userId,
        String name,
        String description,
        Map<String, Object> theme,
        Map<String, Object> settings,
        boolean defaultTemplate,
        Instant createdAt,
        Instant updatedAt
) {
}
