package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.ChangeLogRepository;
import com.wechat.publisher.common.model.ChangeLog;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 更新日志仓储实现。
 */
@Repository
public class JdbcChangeLogRepository implements ChangeLogRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcChangeLogRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<ChangeLog> findRecent() {
        return jdbcTemplate.query("SELECT * FROM change_log ORDER BY created_at DESC LIMIT 20", this::map);
    }

    private ChangeLog map(ResultSet rs, int rowNum) throws SQLException {
        return new ChangeLog(
                rs.getString("id"),
                rs.getString("version"),
                rs.getString("title"),
                rs.getString("content"),
                rs.getTimestamp("created_at").toInstant()
        );
    }
}
