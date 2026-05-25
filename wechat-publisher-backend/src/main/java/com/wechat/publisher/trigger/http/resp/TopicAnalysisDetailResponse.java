package com.wechat.publisher.trigger.http.resp;

import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.common.model.TopicArticle;
import java.util.List;

/**
 * 选题分析详情，包含报告和榜单。
 */
public record TopicAnalysisDetailResponse(
        TopicAnalysis report,
        List<TopicArticle> likeTop,
        List<TopicArticle> interactionTop,
        List<TopicArticle> articles,
        List<String> insights
) {
}
