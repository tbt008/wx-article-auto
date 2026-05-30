package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.WechatAccountRepository;
import com.wechat.publisher.common.model.WechatAccount;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 公众号账号仓储实现。
 */
@Primary
@Repository
public class JdbcWechatAccountRepository implements WechatAccountRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcWechatAccountRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public WechatAccount save(WechatAccount account) {
        jdbcTemplate.update("""
                INSERT INTO wechat_account (id, user_id, name, app_id, app_secret, author, default_thumb_media_id, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE user_id=VALUES(user_id), name=VALUES(name), app_id=VALUES(app_id), app_secret=VALUES(app_secret),
                  author=VALUES(author), default_thumb_media_id=VALUES(default_thumb_media_id), updated_at=VALUES(updated_at)
                """, account.id(), account.userId(), account.name(), account.appId(), account.appSecret(), account.author(), account.defaultThumbMediaId(),
                Timestamp.from(account.createdAt()), Timestamp.from(account.updatedAt()));
        return account;
    }

    @Override
    public Optional<WechatAccount> findById(String id) {
        return jdbcTemplate.query("SELECT * FROM wechat_account WHERE id = ?", this::map, id).stream().findFirst();
    }

    @Override
    public List<WechatAccount> findAll() {
        return jdbcTemplate.query("SELECT * FROM wechat_account ORDER BY updated_at DESC", this::map);
    }

    @Override
    public List<WechatAccount> findByUserId(Long userId) {
        return jdbcTemplate.query("SELECT * FROM wechat_account WHERE user_id = ? ORDER BY updated_at DESC", this::map, userId);
    }

    @Override
    public Optional<WechatAccount> findFirstByUserId(Long userId) {
        return jdbcTemplate.query("SELECT * FROM wechat_account WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1", this::map, userId)
                .stream()
                .findFirst();
    }

    @Override
    public void deleteById(String id) {
        jdbcTemplate.update("DELETE FROM wechat_account WHERE id = ?", id);
    }

    private WechatAccount map(ResultSet rs, int rowNum) throws SQLException {
        return new WechatAccount(
                rs.getString("id"),
                rs.getLong("user_id"),
                rs.getString("name"),
                rs.getString("app_id"),
                rs.getString("app_secret"),
                rs.getString("author"),
                rs.getString("default_thumb_media_id"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()
        );
    }
}
