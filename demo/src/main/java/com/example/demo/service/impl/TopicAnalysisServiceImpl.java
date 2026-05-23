package com.example.demo.service.impl;

import com.example.demo.common.model.TopicAnalysis;
import com.example.demo.common.model.TopicArticle;
import com.example.demo.common.util.IdGenerator;
import com.example.demo.service.TopicAnalysisService;
import com.example.demo.trigger.http.req.CreateTopicAnalysisRequest;
import com.example.demo.trigger.http.resp.TopicAnalysisDetailResponse;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * 选题分析服务。外部搜索 adapter 暂以稳定生成器模拟，接口边界保持可替换。
 */
@Service
public class TopicAnalysisServiceImpl implements TopicAnalysisService {

    private final Map<String, TopicAnalysis> reports = new LinkedHashMap<>();
    private final Map<String, List<TopicArticle>> articleStore = new LinkedHashMap<>();

    @Override
    public synchronized TopicAnalysis create(CreateTopicAnalysisRequest request) {
        String keyword = request.keyword() == null ? "" : request.keyword().trim();
        if (keyword.isBlank()) {
            throw new IllegalArgumentException("关键词不能为空");
        }
        String range = request.range() == null || request.range().isBlank() ? "最近 7 天" : request.range();
        return buildReport(keyword, range);
    }

    @Override
    public synchronized List<TopicAnalysis> list(String keyword) {
        return reports.values().stream()
                .filter(report -> keyword == null || keyword.isBlank() || report.keyword().contains(keyword.trim()))
                .sorted(Comparator.comparing(TopicAnalysis::updatedAt).reversed())
                .toList();
    }

    @Override
    public synchronized TopicAnalysisDetailResponse detail(String id) {
        TopicAnalysis report = requireReport(id);
        List<TopicArticle> articles = articleStore.getOrDefault(id, List.of());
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
    public synchronized TopicAnalysis rerun(String id) {
        TopicAnalysis existing = requireReport(id);
        reports.remove(id);
        articleStore.remove(id);
        return buildReport(existing.keyword(), existing.range());
    }

    @Override
    public synchronized void delete(String id) {
        requireReport(id);
        reports.remove(id);
        articleStore.remove(id);
    }

    private TopicAnalysis buildReport(String keyword, String range) {
        Instant now = Instant.now();
        String id = IdGenerator.next("topic");
        List<TopicArticle> articles = generateArticles(id, keyword, now);
        List<String> insights = List.of(
                "策略：围绕「" + keyword + "」拆出人群痛点、场景教程和案例复盘三类选题。",
                "趋势：高互动文章通常标题更具体，包含时间、结果或明确收益。",
                "机会：可以避开泛科普，优先做可复制清单、SOP 和对比测评。"
        );
        TopicAnalysis report = new TopicAnalysis(id, keyword, range, "COMPLETED", 100, articles.size(), insights, now, now);
        reports.put(id, report);
        articleStore.put(id, articles);
        return report;
    }

    private List<TopicArticle> generateArticles(String analysisId, String keyword, Instant now) {
        List<TopicArticle> articles = new ArrayList<>();
        String[] titlePatterns = {
                "用 %s 做公众号矩阵：一人运营 100 号的排版 SOP",
                "%s 爆文拆解：为什么这类标题更容易被收藏",
                "从 0 到 1 搭建 %s 内容选题库",
                "%s 新手避坑：7 个高频失败原因",
                "一个小团队如何用 %s 提升内容生产效率",
                "%s 赛道观察：最近 30 天的热门文章共同点",
                "别再盲写 %s，先看这份爆款结构清单",
                "%s 案例复盘：阅读量翻倍的三个细节",
                "适合普通人的 %s 内容增长方法",
                "%s 工具流：选题、改写、排版一次跑通"
        };
        for (int index = 0; index < titlePatterns.length; index++) {
            int read = 520 + Math.abs((keyword.hashCode() + index * 713) % 7200);
            int like = 18 + Math.abs((keyword.hashCode() + index * 97) % 420);
            int comments = 3 + Math.abs((keyword.hashCode() + index * 41) % 80);
            double rate = Math.round(((like + comments) * 10000.0 / Math.max(read, 1))) / 100.0;
            String title = String.format(titlePatterns[index], keyword);
            articles.add(new TopicArticle(
                    IdGenerator.next("ta"),
                    analysisId,
                    title,
                    "https://mp.weixin.qq.com/s/demo-" + analysisId + "-" + index,
                    index % 2 == 0 ? "内容工厂观察" : "增长案例库",
                    read,
                    like,
                    comments,
                    rate,
                    now.minus(index + 1L, ChronoUnit.DAYS),
                    "围绕「" + keyword + "」的高热样本，适合作为标题结构和内容角度参考。"
            ));
        }
        return articles;
    }

    private TopicAnalysis requireReport(String id) {
        TopicAnalysis report = reports.get(id);
        if (report == null) {
            throw new IllegalArgumentException("分析报告不存在：" + id);
        }
        return report;
    }
}
