package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.AppUserRepository;
import com.example.demo.common.model.AppUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 用户仓储实现。
 */
@Repository
public class JdbcAppUserRepository implements AppUserRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcAppUserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Optional<AppUser> findByUsername(String username) {
        return jdbcTemplate.query("SELECT * FROM app_user WHERE username = ?", this::map, username).stream().findFirst();
    }

    private AppUser map(ResultSet rs, int rowNum) throws SQLException {
        return new AppUser(
                rs.getString("id"),
                rs.getString("username"),
                rs.getString("password"),
                rs.getString("display_name"),
                rs.getString("role"),
                rs.getTimestamp("created_at").toInstant()
        );
    }
}
