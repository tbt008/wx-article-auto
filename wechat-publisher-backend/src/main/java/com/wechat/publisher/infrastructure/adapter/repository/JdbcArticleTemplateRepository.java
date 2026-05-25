package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.ArticleTemplateRepository;
import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.util.JsonUtil;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 排版模板仓储实现。
 */
@Repository
@Primary
public class JdbcArticleTemplateRepository implements ArticleTemplateRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcArticleTemplateRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public ArticleTemplate save(ArticleTemplate template) {
        if (template.defaultTemplate()) {
            jdbcTemplate.update("UPDATE article_template SET default_template = 0 WHERE user_id = ?", template.userId());
        }
        jdbcTemplate.update("""
                INSERT INTO article_template (id, user_id, name, description, theme_json, settings_json, default_template, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE user_id=VALUES(user_id), name=VALUES(name), description=VALUES(description),
                  theme_json=VALUES(theme_json), settings_json=VALUES(settings_json),
                  default_template=VALUES(default_template), updated_at=VALUES(updated_at)
                """, template.id(), template.userId(), template.name(), template.description(),
                JsonUtil.toJson(template.theme()), JsonUtil.toJson(template.settings()),
                template.defaultTemplate() ? 1 : 0, Timestamp.from(template.createdAt()), Timestamp.from(template.updatedAt()));
        return template;
    }

    @Override
    public Optional<ArticleTemplate> findById(String id) {
        return jdbcTemplate.query("SELECT * FROM article_template WHERE id = ?", this::map, id).stream().findFirst();
    }

    @Override
    public List<ArticleTemplate> findAll() {
        return jdbcTemplate.query("SELECT * FROM article_template ORDER BY updated_at DESC", this::map);
    }

    @Override
    public List<ArticleTemplate> findByUserId(Long userId) {
        return jdbcTemplate.query("""
                SELECT * FROM article_template
                WHERE user_id = ? OR user_id = ''
                ORDER BY default_template DESC, updated_at DESC
                """, this::map, userId == null ? "" : userId);
    }

    @Override
    public Optional<ArticleTemplate> findDefault() {
        return jdbcTemplate.query("SELECT * FROM article_template WHERE default_template = 1 LIMIT 1", this::map).stream().findFirst();
    }

    @Override
    public void deleteById(String id) {
        jdbcTemplate.update("DELETE FROM article_template WHERE id = ?", id);
    }

    private ArticleTemplate map(ResultSet rs, int rowNum) throws SQLException {
        return new ArticleTemplate(
                rs.getString("id"),
                rs.getLong("user_id"),
                rs.getString("name"),
                rs.getString("description"),
                JsonUtil.toMap(rs.getString("theme_json")),
                JsonUtil.toMap(rs.getString("settings_json")),
                rs.getBoolean("default_template"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()
        );
    }
}
