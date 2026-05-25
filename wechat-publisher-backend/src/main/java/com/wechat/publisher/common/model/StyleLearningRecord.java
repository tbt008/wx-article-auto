package com.wechat.publisher.common.model;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * 浏览器插件同步到运营台的公众号样式学习记录。
 */
public record StyleLearningRecord(
        String id,
        Long userId,
        String title,
        String sourceUrl,
        String markdown,
        String html,
        Map<String, Object> styleProfile,
        List<String> assets,
        Instant createdAt
) {
}
