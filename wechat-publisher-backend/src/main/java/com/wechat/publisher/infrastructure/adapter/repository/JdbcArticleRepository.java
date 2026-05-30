package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.ArticleRepository;
import com.wechat.publisher.common.model.Article;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 文章仓储实现。
 */
@Repository
@Primary
public class JdbcArticleRepository implements ArticleRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcArticleRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Article save(Article article) {
        jdbcTemplate.update("""
                INSERT INTO article (id, user_id, title, digest, markdown, cover, status, author, template_id, account_id, source_url, style_template_id, created_at, updated_at, published_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE user_id=VALUES(user_id), title=VALUES(title), digest=VALUES(digest), markdown=VALUES(markdown), cover=VALUES(cover),
                  status=VALUES(status), author=VALUES(author), template_id=VALUES(template_id), account_id=VALUES(account_id),
                  source_url=VALUES(source_url), style_template_id=VALUES(style_template_id),
                  updated_at=VALUES(updated_at), published_at=VALUES(published_at)
                """,
                article.id(), article.userId(), article.title(), article.digest(), article.markdown(), article.cover(), article.status(), article.author(),
                article.templateId(), article.accountId(), article.sourceUrl(), article.styleTemplateId(),
                Timestamp.from(article.createdAt()), Timestamp.from(article.updatedAt()),
                article.publishedAt() == null ? null : Timestamp.from(article.publishedAt()));
        return article;
    }

    @Override
    public Optional<Article> findById(String id) {
        List<Article> rows = jdbcTemplate.query("SELECT * FROM article WHERE id = ?", ArticleRowMapper::map, id);
        return rows.stream().findFirst();
    }

    @Override
    public List<Article> findAll(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return jdbcTemplate.query("SELECT * FROM article ORDER BY updated_at DESC LIMIT 200", ArticleRowMapper::map);
        }
        String like = "%" + keyword + "%";
        return jdbcTemplate.query("SELECT * FROM article WHERE title LIKE ? OR digest LIKE ? ORDER BY updated_at DESC LIMIT 200", ArticleRowMapper::map, like, like);
    }

    @Override
    public List<Article> findByUserId(Long userId, String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return jdbcTemplate.query("SELECT * FROM article WHERE user_id = ? ORDER BY updated_at DESC LIMIT 200", ArticleRowMapper::map, userId);
        }
        String like = "%" + keyword + "%";
        return jdbcTemplate.query("""
                SELECT * FROM article
                WHERE user_id = ? AND (title LIKE ? OR digest LIKE ?)
                ORDER BY updated_at DESC LIMIT 200
                """, ArticleRowMapper::map, userId, like, like);
    }

    @Override
    public void deleteById(String id) {
        jdbcTemplate.update("DELETE FROM article WHERE id = ?", id);
    }

    @Override
    public long countAll() {
        Long value = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM article", Long.class);
        return value == null ? 0 : value;
    }

    @Override
    public long countByUserId(Long userId) {
        Long value = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM article WHERE user_id = ?", Long.class, userId);
        return value == null ? 0 : value;
    }

    @Override
    public long countByStatus(String status) {
        Long value = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM article WHERE status = ?", Long.class, status);
        return value == null ? 0 : value;
    }

    @Override
    public long countByUserIdAndStatus(Long userId, String status) {
        Long value = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM article WHERE user_id = ? AND status = ?", Long.class, userId, status);
        return value == null ? 0 : value;
    }
}
