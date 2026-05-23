package com.example.demo.common.model;

import java.time.Instant;
import java.util.Map;

/**
 * 公众号排版模板，保存前端当前主题与排版设置的 JSON 结构。
 */
public record ArticleTemplate(
        String id,
        String name,
        Map<String, Object> theme,
        Map<String, Object> settings,
        boolean defaultTemplate,
        Instant createdAt,
        Instant updatedAt
) {
}
