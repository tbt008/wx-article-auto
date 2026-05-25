package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.common.model.TopicArticle;
import java.util.List;
import java.util.Optional;

/**
 * 选题分析仓储端口，隔离报告与热门文章快照的持久化细节。
 */
public interface TopicAnalysisRepository {

    /**
     * 保存选题分析报告及其文章快照。
     *
     * @param report 关键词分析报告
     * @param articles 本次分析生成的文章样本
     * @return 已保存的报告
     */
    TopicAnalysis save(TopicAnalysis report, List<TopicArticle> articles);

    /**
     * 按 ID 查询单份分析报告。
     *
     * @param id 报告 ID
     * @return 存在时返回报告
     */
    Optional<TopicAnalysis> findById(String id);

    /**
     * 查询分析报告列表，可按关键词模糊过滤。
     *
     * @param keyword 关键词过滤条件，可为空
     * @return 按更新时间倒序返回报告
     */
    List<TopicAnalysis> findAll(String keyword);

    /**
     * 查询报告关联的文章快照。
     *
     * @param analysisId 报告 ID
     * @return 按发布时间倒序返回文章样本
     */
    List<TopicArticle> findArticles(String analysisId);

    /**
     * 删除报告及其文章快照。
     *
     * @param id 报告 ID
     */
    void delete(String id);
}
