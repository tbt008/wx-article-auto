package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.AppUserRepository;
import com.wechat.publisher.common.model.AppUser;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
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

    @Override
    public AppUser create(String username, String passwordHash, String displayName, String role) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement statement = connection.prepareStatement(
                    "INSERT INTO app_user (username, password, display_name, role) VALUES (?, ?, ?, ?)",
                    new String[]{"id"}
            );
            statement.setString(1, username);
            statement.setString(2, passwordHash);
            statement.setString(3, displayName);
            statement.setString(4, role);
            return statement;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("用户创建失败，未返回主键");
        }
        return findByUsername(username).orElseThrow(() -> new IllegalStateException("用户创建后读取失败"));
    }

    private AppUser map(ResultSet rs, int rowNum) throws SQLException {
        return new AppUser(
                rs.getLong("id"),
                rs.getString("username"),
                rs.getString("password"),
                rs.getString("display_name"),
                rs.getString("role"),
                rs.getTimestamp("created_at").toInstant()
        );
    }
}
