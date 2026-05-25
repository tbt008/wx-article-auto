package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.TopicAnalysisRepository;
import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.common.model.TopicArticle;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * MySQL 选题分析仓储实现，负责报告和文章快照的原子保存与查询。
 */
@Repository
public class JdbcTopicAnalysisRepository implements TopicAnalysisRepository {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {
    };

    private final JdbcTemplate jdbcTemplate;

    public JdbcTopicAnalysisRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    @Transactional
    public TopicAnalysis save(TopicAnalysis report, List<TopicArticle> articles) {
        jdbcTemplate.update("""
                INSERT INTO topic_analysis (id, keyword, range_label, status, progress, article_count, insights_json, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE keyword=VALUES(keyword), range_label=VALUES(range_label), status=VALUES(status),
                  progress=VALUES(progress), article_count=VALUES(article_count), insights_json=VALUES(insights_json),
                  updated_at=VALUES(updated_at)
                """,
                report.id(), report.keyword(), report.range(), report.status(), report.progress(), report.articleCount(),
                toInsightsJson(report.insights()), Timestamp.from(report.createdAt()), Timestamp.from(report.updatedAt()));
        jdbcTemplate.update("DELETE FROM topic_analysis_article WHERE analysis_id = ?", report.id());
        for (TopicArticle article : articles) {
            jdbcTemplate.update("""
                    INSERT INTO topic_analysis_article (id, analysis_id, title, url, account_name, read_count, like_count, comment_count, interaction_rate, published_at, summary)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    article.id(), article.analysisId(), article.title(), article.url(), article.accountName(),
                    article.readCount(), article.likeCount(), article.commentCount(), article.interactionRate(),
                    article.publishedAt() == null ? null : Timestamp.from(article.publishedAt()), article.summary());
        }
        return report;
    }

    @Override
    public Optional<TopicAnalysis> findById(String id) {
        return jdbcTemplate.query("SELECT * FROM topic_analysis WHERE id = ?", this::mapReport, id).stream().findFirst();
    }

    @Override
    public List<TopicAnalysis> findAll(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return jdbcTemplate.query("SELECT * FROM topic_analysis ORDER BY updated_at DESC LIMIT 100", this::mapReport);
        }
        String like = "%" + keyword.trim() + "%";
        return jdbcTemplate.query("SELECT * FROM topic_analysis WHERE keyword LIKE ? ORDER BY updated_at DESC LIMIT 100", this::mapReport, like);
    }

    @Override
    public List<TopicArticle> findArticles(String analysisId) {
        return jdbcTemplate.query(
                "SELECT * FROM topic_analysis_article WHERE analysis_id = ? ORDER BY published_at DESC, id DESC",
                this::mapArticle,
                analysisId
        );
    }

    @Override
    @Transactional
    public void delete(String id) {
        jdbcTemplate.update("DELETE FROM topic_analysis_article WHERE analysis_id = ?", id);
        jdbcTemplate.update("DELETE FROM topic_analysis WHERE id = ?", id);
    }

    private TopicAnalysis mapReport(ResultSet rs, int rowNum) throws SQLException {
        return new TopicAnalysis(
                rs.getString("id"),
                rs.getString("keyword"),
                rs.getString("range_label"),
                rs.getString("status"),
                rs.getInt("progress"),
                rs.getInt("article_count"),
                toInsights(rs.getString("insights_json")),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()
        );
    }

    private TopicArticle mapArticle(ResultSet rs, int rowNum) throws SQLException {
        Timestamp publishedAt = rs.getTimestamp("published_at");
        return new TopicArticle(
                rs.getString("id"),
                rs.getString("analysis_id"),
                rs.getString("title"),
                rs.getString("url"),
                rs.getString("account_name"),
                rs.getInt("read_count"),
                rs.getInt("like_count"),
                rs.getInt("comment_count"),
                rs.getDouble("interaction_rate"),
                publishedAt == null ? null : publishedAt.toInstant(),
                rs.getString("summary")
        );
    }

    private String toInsightsJson(List<String> insights) {
        try {
            return OBJECT_MAPPER.writeValueAsString(insights == null ? List.of() : insights);
        } catch (Exception exception) {
            throw new IllegalArgumentException("选题洞察序列化失败", exception);
        }
    }

    private List<String> toInsights(String value) {
        try {
            if (value == null || value.isBlank()) {
                return List.of();
            }
            return OBJECT_MAPPER.readValue(value, STRING_LIST_TYPE);
        } catch (Exception exception) {
            throw new IllegalArgumentException("选题洞察解析失败", exception);
        }
    }
}
