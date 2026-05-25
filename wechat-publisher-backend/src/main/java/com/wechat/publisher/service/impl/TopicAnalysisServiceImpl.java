package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.port.TopicSearchPort;
import com.wechat.publisher.adapter.repository.TopicAnalysisRepository;
import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.common.model.TopicArticle;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.service.TopicAnalysisService;
import com.wechat.publisher.trigger.http.req.CreateTopicAnalysisRequest;
import com.wechat.publisher.trigger.http.resp.TopicAnalysisDetailResponse;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * 选题分析服务。负责触发真实文章搜索、沉淀报告并生成面向运营的洞察。
 */
@Service
public class TopicAnalysisServiceImpl implements TopicAnalysisService {

    private final TopicAnalysisRepository topicAnalysisRepository;
    private final TopicSearchPort topicSearchPort;

    public TopicAnalysisServiceImpl(TopicAnalysisRepository topicAnalysisRepository, TopicSearchPort topicSearchPort) {
        this.topicAnalysisRepository = topicAnalysisRepository;
        this.topicSearchPort = topicSearchPort;
    }

    @Override
    public TopicAnalysis create(CreateTopicAnalysisRequest request) {
        String keyword = request.keyword() == null ? "" : request.keyword().trim();
        if (keyword.isBlank()) {
            throw new IllegalArgumentException("关键词不能为空");
        }
        String range = request.range() == null || request.range().isBlank() ? "最近 7 天" : request.range();
        return buildReport(keyword, range);
    }

    @Override
    public List<TopicAnalysis> list(String keyword) {
        return topicAnalysisRepository.findAll(keyword);
    }

    @Override
    public TopicAnalysisDetailResponse detail(String id) {
        TopicAnalysis report = requireReport(id);
        List<TopicArticle> articles = topicAnalysisRepository.findArticles(id);
        List<TopicArticle> likeTop = articles.stream()
                .sorted(Comparator.comparingInt(TopicArticle::likeCount).reversed())
                .limit(5)
                .toList();
        List<TopicArticle> interactionTop = articles.stream()
                .sorted(Comparator.comparingDouble(TopicArticle::interactionRate).reversed())
                .limit(5)
                .toList();
        return new TopicAnalysisDetailResponse(report, likeTop, interactionTop, articles, report.insights());
    }

    @Override
    public TopicAnalysis rerun(String id) {
        TopicAnalysis existing = requireReport(id);
        topicAnalysisRepository.delete(id);
        return buildReport(existing.keyword(), existing.range());
    }

    @Override
    public void delete(String id) {
        requireReport(id);
        topicAnalysisRepository.delete(id);
    }

    private TopicAnalysis buildReport(String keyword, String range) {
        Instant now = Instant.now();
        String id = IdGenerator.next("topic");
        List<TopicArticle> articles = topicSearchPort.searchArticles(id, keyword, range);
        List<String> insights = buildInsights(keyword, articles);
        TopicAnalysis report = new TopicAnalysis(id, keyword, range, "COMPLETED", 100, articles.size(), insights, now, now);
        return topicAnalysisRepository.save(report, articles);
    }

    private List<String> buildInsights(String keyword, List<TopicArticle> articles) {
        long accountCount = articles.stream()
                .map(TopicArticle::accountName)
                .filter(account -> account != null && !account.isBlank())
                .distinct()
                .count();
        List<String> sampleTitles = articles.stream()
                .map(TopicArticle::title)
                .limit(3)
                .toList();
        return List.of(
                "数据源：来自搜狗微信公开搜索结果，共抓取 " + articles.size() + " 篇真实公众号文章，覆盖 " + accountCount + " 个公众号。",
                "选题观察：围绕「" + keyword + "」的标题高频使用具体对象、结果承诺或场景词，可优先拆成教程、清单、案例复盘。",
                "样本标题：" + String.join("；", sampleTitles),
                "指标说明：公开搜索页不提供真实阅读数、点赞数和评论数，因此榜单按发布时间展示，不伪造互动数据。"
        );
    }

    private TopicAnalysis requireReport(String id) {
        return topicAnalysisRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("分析报告不存在：" + id));
    }
}
