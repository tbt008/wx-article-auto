package com.wechat.publisher.common.model;

import java.time.Instant;
import java.util.List;

/**
 * 关键词选题分析报告。
 */
public record TopicAnalysis(
        String id,
        String keyword,
        String range,
        String status,
        int progress,
        int articleCount,
        List<String> insights,
        Instant createdAt,
        Instant updatedAt
) {
}
