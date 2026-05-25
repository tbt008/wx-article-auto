package com.wechat.publisher.adapter.port;

import com.wechat.publisher.common.model.TopicArticle;
import java.util.List;

/**
 * 选题文章搜索端口，面向业务暴露真实文章样本获取能力。
 */
public interface TopicSearchPort {

    /**
     * 按关键词搜索公开公众号文章。
     *
     * @param analysisId 本次分析报告 ID，用于生成文章快照关联关系
     * @param keyword 搜索关键词
     * @param range 时间范围标签，供实现层按能力过滤或忽略
     * @return 真实搜索结果转换后的文章快照
     */
    List<TopicArticle> searchArticles(String analysisId, String keyword, String range);
}
