package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.common.model.Article;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * 文章表行映射器。
 */
final class ArticleRowMapper {

    private ArticleRowMapper() {
    }

    static Article map(ResultSet rs, int rowNum) throws SQLException {
        return new Article(
                rs.getString("id"),
                rs.getLong("user_id"),
                rs.getString("title"),
                rs.getString("digest"),
                rs.getString("markdown"),
                rs.getString("cover"),
                rs.getString("status"),
                rs.getString("author"),
                rs.getString("template_id"),
                rs.getString("account_id"),
                rs.getString("source_url"),
                rs.getString("style_template_id"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant(),
                rs.getTimestamp("published_at") == null ? null : rs.getTimestamp("published_at").toInstant()
        );
    }
}
