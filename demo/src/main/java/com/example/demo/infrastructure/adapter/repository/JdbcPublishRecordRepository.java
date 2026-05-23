package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.PublishRecordRepository;
import com.example.demo.common.model.PublishRecord;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 发布记录仓储实现。
 */
@Primary
@Repository
public class JdbcPublishRecordRepository implements PublishRecordRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcPublishRecordRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public PublishRecord save(PublishRecord record) {
        jdbcTemplate.update("""
                INSERT INTO publish_record (id, article_id, title, account_id, template_id, status, draft_media_id, message, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, record.id(), record.articleId(), record.title(), record.accountId(), record.templateId(), record.status(), record.draftMediaId(), record.message(), record.createdAt());
        return record;
    }

    @Override
    public List<PublishRecord> findRecent() {
        return jdbcTemplate.query("SELECT * FROM publish_record ORDER BY created_at DESC LIMIT 100", this::map);
    }

    private PublishRecord map(ResultSet rs, int rowNum) throws SQLException {
        return new PublishRecord(
                rs.getString("id"),
                rs.getString("article_id"),
                rs.getString("title"),
                rs.getString("account_id"),
                rs.getString("template_id"),
                rs.getString("status"),
                rs.getString("draft_media_id"),
                rs.getString("message"),
                rs.getTimestamp("created_at").toInstant()
        );
    }
}
