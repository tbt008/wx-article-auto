package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.WechatImageMaterialRepository;
import com.wechat.publisher.common.model.WechatImageMaterial;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * MySQL 微信图片素材映射仓储实现。
 */
@Primary
@Repository
public class JdbcWechatImageMaterialRepository implements WechatImageMaterialRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcWechatImageMaterialRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public WechatImageMaterial save(WechatImageMaterial material) {
        jdbcTemplate.update("""
                INSERT INTO wechat_image_material
                (id, user_id, account_id, usage_type, original_name, content_type, size_bytes, sha256, media_id, wechat_url, display_status, probe_message, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE usage_type=VALUES(usage_type), original_name=VALUES(original_name), content_type=VALUES(content_type),
                  size_bytes=VALUES(size_bytes), sha256=VALUES(sha256), media_id=VALUES(media_id), wechat_url=VALUES(wechat_url),
                  display_status=VALUES(display_status), probe_message=VALUES(probe_message), updated_at=VALUES(updated_at)
                """,
                material.id(), material.userId(), material.accountId(), material.usageType(), material.originalName(),
                material.contentType(), material.sizeBytes(), material.sha256(), material.mediaId(), material.wechatUrl(),
                material.displayStatus(), material.probeMessage(), Timestamp.from(material.createdAt()), Timestamp.from(material.updatedAt()));
        return material;
    }

    @Override
    public Optional<WechatImageMaterial> findById(String id) {
        return jdbcTemplate.query("SELECT * FROM wechat_image_material WHERE id = ?", this::map, id).stream().findFirst();
    }

    @Override
    public List<WechatImageMaterial> findByAccountId(Long userId, String accountId) {
        return jdbcTemplate.query("""
                SELECT * FROM wechat_image_material
                WHERE user_id = ? AND account_id = ?
                ORDER BY updated_at DESC
                """, this::map, userId, accountId);
    }

    @Override
    public void deleteById(String id) {
        jdbcTemplate.update("DELETE FROM wechat_image_material WHERE id = ?", id);
    }

    @Override
    public void deleteByAccountId(String accountId) {
        jdbcTemplate.update("DELETE FROM wechat_image_material WHERE account_id = ?", accountId);
    }

    private WechatImageMaterial map(ResultSet rs, int rowNum) throws SQLException {
        return new WechatImageMaterial(
                rs.getString("id"),
                rs.getLong("user_id"),
                rs.getString("account_id"),
                rs.getString("usage_type"),
                rs.getString("original_name"),
                rs.getString("content_type"),
                rs.getLong("size_bytes"),
                rs.getString("sha256"),
                rs.getString("media_id"),
                rs.getString("wechat_url"),
                rs.getString("display_status"),
                rs.getString("probe_message"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()
        );
    }
}
