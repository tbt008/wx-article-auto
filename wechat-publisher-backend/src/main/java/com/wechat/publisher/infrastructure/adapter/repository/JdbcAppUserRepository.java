package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.AppUserRepository;
import com.wechat.publisher.common.model.AppUser;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import java.util.UUID;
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
        return jdbcTemplate.query("SELECT * FROM app_user WHERE username = ? OR email = ?", this::map, username, username).stream().findFirst();
    }

    @Override
    public Optional<AppUser> findById(Long id) {
        return jdbcTemplate.query("SELECT * FROM app_user WHERE id = ?", this::map, id).stream().findFirst();
    }

    @Override
    public AppUser create(String username, String email, String passwordHash, String displayName, String role) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement statement = connection.prepareStatement(
                    "INSERT INTO app_user (uuid, username, email, password, display_name, role) VALUES (?, ?, ?, ?, ?, ?)",
                    new String[]{"id"}
            );
            statement.setString(1, UUID.randomUUID().toString());
            statement.setString(2, username);
            statement.setString(3, email);
            statement.setString(4, passwordHash);
            statement.setString(5, displayName);
            statement.setString(6, role);
            return statement;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("用户创建失败，未返回主键");
        }
        return findByUsername(username).orElseThrow(() -> new IllegalStateException("用户创建后读取失败"));
    }

    @Override
    public AppUser updateProfile(Long id, String displayName, String avatarUrl, String passwordHash) {
        if (passwordHash == null || passwordHash.isBlank()) {
            jdbcTemplate.update("UPDATE app_user SET display_name = ?, avatar_url = ? WHERE id = ?", displayName, avatarUrl, id);
        } else {
            jdbcTemplate.update("UPDATE app_user SET display_name = ?, avatar_url = ?, password = ? WHERE id = ?", displayName, avatarUrl, passwordHash, id);
        }
        return findById(id).orElseThrow(() -> new IllegalStateException("用户更新后读取失败"));
    }

    private AppUser map(ResultSet rs, int rowNum) throws SQLException {
        return new AppUser(
                rs.getLong("id"),
                rs.getString("uuid"),
                rs.getString("username"),
                rs.getString("email"),
                rs.getString("password"),
                rs.getString("display_name"),
                rs.getString("avatar_url"),
                rs.getString("role"),
                rs.getTimestamp("created_at").toInstant()
        );
    }
}
