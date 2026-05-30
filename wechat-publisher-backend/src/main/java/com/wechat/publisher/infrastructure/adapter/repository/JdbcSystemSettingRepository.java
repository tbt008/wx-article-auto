package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.SystemSettingRepository;
import java.util.Optional;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 系统设置仓储实现。
 */
@Repository
@Profile("!in-memory")
public class JdbcSystemSettingRepository implements SystemSettingRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcSystemSettingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Optional<String> findValue(String key) {
        try {
            return Optional.ofNullable(jdbcTemplate.queryForObject(
                    "SELECT setting_value FROM system_setting WHERE setting_key = ?",
                    String.class,
                    key
            ));
        } catch (EmptyResultDataAccessException exception) {
            return Optional.empty();
        }
    }

    @Override
    public void saveValue(String key, String value) {
        jdbcTemplate.update("""
                INSERT INTO system_setting (setting_key, setting_value)
                VALUES (?, ?)
                ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
                """, key, value == null ? "" : value);
    }
}
