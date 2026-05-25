package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 选题分析中的外部热门文章快照。
 */
public record TopicArticle(
        String id,
        String analysisId,
        String title,
        String url,
        String accountName,
        int readCount,
        int likeCount,
        int commentCount,
        double interactionRate,
        Instant publishedAt,
        String summary
) {
}
