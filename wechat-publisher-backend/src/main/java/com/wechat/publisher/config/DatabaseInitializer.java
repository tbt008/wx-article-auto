package com.wechat.publisher.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * 数据库初始化器。启动时只创建缺失表和默认数据，不删除、不清空已有业务数据。
 */
@Component
public class DatabaseInitializer {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void init() {
        try {
            migrateUserIdsToNumericPrimaryKey();
            createTables();
            seedDefaults();
        } catch (Exception exception) {
            System.err.println("Database initialization skipped: " + exception.getMessage());
        }
    }

    private void createTables() {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS app_user (
                  id BIGINT PRIMARY KEY AUTO_INCREMENT,
                  uuid CHAR(36) NOT NULL UNIQUE,
                  username VARCHAR(64) NOT NULL UNIQUE,
                  email VARCHAR(128) NOT NULL UNIQUE,
                  password VARCHAR(128) NOT NULL,
                  display_name VARCHAR(64) NOT NULL,
                  role VARCHAR(32) NOT NULL,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("app_user", "uuid", "CHAR(36) NULL");
        addColumnIfMissing("app_user", "email", "VARCHAR(128) DEFAULT ''");
        addColumnIfMissing("app_user", "avatar_url", "VARCHAR(1024) DEFAULT ''");
        backfillUserUuid();
        backfillUserEmail();
        ensureUserUuidConstraints();
        ensureUserEmailConstraints();
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS article (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  title VARCHAR(255) NOT NULL,
                  digest VARCHAR(512) DEFAULT '',
                  markdown MEDIUMTEXT NOT NULL,
                  cover VARCHAR(1024) DEFAULT '',
                  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
                  author VARCHAR(64) DEFAULT '',
                  template_id VARCHAR(64) DEFAULT '',
                  account_id VARCHAR(64) DEFAULT '',
                  source_url VARCHAR(1024) DEFAULT '',
                  style_template_id VARCHAR(64) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  published_at TIMESTAMP NULL,
                  INDEX idx_article_user (user_id),
                  INDEX idx_article_status (status),
                  INDEX idx_article_updated_at (updated_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("article", "user_id", "VARCHAR(64) DEFAULT ''");
        ensureNumericUserIdColumn("article");
        addColumnIfMissing("article", "source_url", "VARCHAR(1024) DEFAULT ''");
        addColumnIfMissing("article", "style_template_id", "VARCHAR(64) DEFAULT ''");
        addColumnIfMissing("article", "cover", "VARCHAR(1024) DEFAULT ''");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS wechat_account (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  name VARCHAR(128) NOT NULL,
                  app_id VARCHAR(128) DEFAULT '',
                  app_secret VARCHAR(255) DEFAULT '',
                  author VARCHAR(64) DEFAULT '',
                  default_thumb_media_id VARCHAR(255) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                  ,
                  INDEX idx_account_user (user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("wechat_account", "user_id", "VARCHAR(64) DEFAULT ''");
        ensureNumericUserIdColumn("wechat_account");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS article_template (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  name VARCHAR(128) NOT NULL,
                  description VARCHAR(512) DEFAULT '',
                  theme_json JSON NOT NULL,
                  settings_json JSON NOT NULL,
                  default_template TINYINT(1) NOT NULL DEFAULT 0,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_template_user (user_id),
                  INDEX idx_template_default (default_template)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("article_template", "user_id", "VARCHAR(64) DEFAULT ''");
        ensureNumericUserIdColumn("article_template");
        addColumnIfMissing("article_template", "description", "VARCHAR(512) DEFAULT ''");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS publish_record (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  article_id VARCHAR(64) DEFAULT '',
                  title VARCHAR(255) NOT NULL,
                  account_id VARCHAR(64) DEFAULT '',
                  template_id VARCHAR(64) DEFAULT '',
                  status VARCHAR(32) NOT NULL,
                  draft_media_id VARCHAR(255) DEFAULT '',
                  message VARCHAR(1024) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_publish_user (user_id),
                  INDEX idx_publish_article (article_id),
                  INDEX idx_publish_created_at (created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("publish_record", "user_id", "VARCHAR(64) DEFAULT ''");
        ensureNumericUserIdColumn("publish_record");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS wechat_image_material (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  account_id VARCHAR(64) NOT NULL,
                  usage_type VARCHAR(32) NOT NULL,
                  original_name VARCHAR(255) DEFAULT '',
                  content_type VARCHAR(128) DEFAULT '',
                  size_bytes BIGINT NOT NULL DEFAULT 0,
                  sha256 VARCHAR(64) DEFAULT '',
                  media_id VARCHAR(255) DEFAULT '',
                  wechat_url VARCHAR(1024) DEFAULT '',
                  display_status VARCHAR(32) NOT NULL DEFAULT 'unchecked',
                  probe_message VARCHAR(512) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_wechat_material_user_account (user_id, account_id),
                  INDEX idx_wechat_material_sha (sha256),
                  INDEX idx_wechat_material_status (display_status)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS change_log (
                  id VARCHAR(64) PRIMARY KEY,
                  version VARCHAR(32) NOT NULL,
                  title VARCHAR(128) NOT NULL,
                  content TEXT NOT NULL,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS system_setting (
                  setting_key VARCHAR(64) PRIMARY KEY,
                  setting_value TEXT NOT NULL,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS style_learning_api_key (
                  api_key VARCHAR(96) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  last_used_at TIMESTAMP NULL,
                  INDEX idx_style_key_user (user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS style_learning_record (
                  id VARCHAR(64) PRIMARY KEY,
                  user_id BIGINT NOT NULL DEFAULT 1,
                  title VARCHAR(255) NOT NULL,
                  source_url VARCHAR(1024) DEFAULT '',
                  markdown MEDIUMTEXT NOT NULL,
                  html MEDIUMTEXT NOT NULL,
                  style_profile_json JSON NOT NULL,
                  assets_json JSON NOT NULL,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_style_record_user (user_id),
                  INDEX idx_style_record_created_at (created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS topic_analysis (
                  id VARCHAR(64) PRIMARY KEY,
                  keyword VARCHAR(128) NOT NULL,
                  range_label VARCHAR(32) NOT NULL,
                  status VARCHAR(32) NOT NULL,
                  progress INT NOT NULL DEFAULT 0,
                  article_count INT NOT NULL DEFAULT 0,
                  insights_json JSON NOT NULL,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_topic_keyword (keyword),
                  INDEX idx_topic_updated_at (updated_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS topic_analysis_article (
                  id VARCHAR(64) PRIMARY KEY,
                  analysis_id VARCHAR(64) NOT NULL,
                  title VARCHAR(255) NOT NULL,
                  url VARCHAR(1024) DEFAULT '',
                  account_name VARCHAR(128) DEFAULT '',
                  read_count INT NOT NULL DEFAULT 0,
                  like_count INT NOT NULL DEFAULT 0,
                  comment_count INT NOT NULL DEFAULT 0,
                  interaction_rate DOUBLE NOT NULL DEFAULT 0,
                  published_at TIMESTAMP NULL,
                  summary VARCHAR(1024) DEFAULT '',
                  INDEX idx_topic_article_analysis (analysis_id),
                  INDEX idx_topic_article_likes (like_count),
                  INDEX idx_topic_article_interaction (interaction_rate)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
    }

    private void seedDefaults() {
        jdbcTemplate.update("""
                INSERT IGNORE INTO app_user (id, uuid, username, email, password, display_name, role)
                VALUES (1, UUID(), 'admin@example.com', 'admin@example.com', 'admin123', '管理员', 'ADMIN')
                """);
        backfillUserUuid();
        backfillUserEmail();
        jdbcTemplate.update("""
                INSERT IGNORE INTO change_log (id, version, title, content)
                VALUES ('log_001', '0.2.0', '公众号运营后台成型', '新增文章库、Agent 接口、公众号发布记录、模板和账号管理。')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO wechat_account (id, user_id, name, app_id, app_secret, author, default_thumb_media_id)
                VALUES (?, 1, ?, '', '', ?, ?)
                """, "acc_default", "默认公众号", "AI", "");
        jdbcTemplate.update("""
                INSERT IGNORE INTO article_template (id, user_id, name, theme_json, settings_json, default_template)
                VALUES ('tpl_default', 1, '默认排版模板', '{"primary":"#246bfe","text":"#1f2937"}', '{}', 1)
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO system_setting (setting_key, setting_value)
                VALUES ('contact_author', '作者微信/邮箱可在这里配置。')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO system_setting (setting_key, setting_value)
                VALUES ('announcements', '[]')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO system_setting (setting_key, setting_value)
                VALUES ('announcements_enabled', 'true')
                """);
    }

    private void addColumnIfMissing(String table, String column, String definition) {
        try {
            jdbcTemplate.execute("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition);
        } catch (Exception ignored) {
            // Some MySQL versions do not support ADD COLUMN IF NOT EXISTS.
        }
    }

    private void ensureNumericUserIdColumn(String table) {
        try {
            jdbcTemplate.update("UPDATE " + table + " SET user_id = '1' WHERE user_id IS NULL OR user_id = '' OR user_id = 'admin' OR user_id = 'user_admin'");
            jdbcTemplate.execute("ALTER TABLE " + table + " MODIFY COLUMN user_id BIGINT NOT NULL DEFAULT 1");
        } catch (Exception ignored) {
            // Older local schemas are best-effort migrated during startup.
        }
    }

    private void backfillUserUuid() {
        try {
            jdbcTemplate.update("UPDATE app_user SET uuid = UUID() WHERE uuid IS NULL OR uuid = ''");
        } catch (Exception ignored) {
            // The uuid column may not exist yet on very old local schemas.
        }
    }

    private void ensureUserUuidConstraints() {
        try {
            jdbcTemplate.execute("ALTER TABLE app_user MODIFY COLUMN uuid CHAR(36) NOT NULL");
        } catch (Exception ignored) {
            // Keep startup resilient if the local database has incompatible legacy rows.
        }
        try {
            jdbcTemplate.execute("CREATE UNIQUE INDEX idx_app_user_uuid ON app_user (uuid)");
        } catch (Exception ignored) {
            // Index already exists on fresh schemas.
        }
    }

    private void backfillUserEmail() {
        try {
            jdbcTemplate.update("UPDATE app_user SET email = CONCAT(username, '@local.dev') WHERE email IS NULL OR email = ''");
        } catch (Exception ignored) {
            // The email column may not exist yet on very old local schemas.
        }
    }

    private void ensureUserEmailConstraints() {
        try {
            jdbcTemplate.execute("ALTER TABLE app_user MODIFY COLUMN email VARCHAR(128) NOT NULL");
        } catch (Exception ignored) {
            // Keep startup resilient if old rows contain incompatible values.
        }
        try {
            jdbcTemplate.execute("CREATE UNIQUE INDEX idx_app_user_email ON app_user (email)");
        } catch (Exception ignored) {
            // Index already exists on fresh schemas.
        }
    }

    private void migrateUserIdsToNumericPrimaryKey() {
        try {
            jdbcTemplate.execute("ALTER TABLE app_user MODIFY COLUMN id BIGINT NOT NULL AUTO_INCREMENT");
        } catch (Exception ignored) {
            try {
                jdbcTemplate.execute("ALTER TABLE app_user DROP PRIMARY KEY");
                jdbcTemplate.execute("ALTER TABLE app_user MODIFY COLUMN id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY");
            } catch (Exception ignoredAgain) {
                // Fresh schemas already use numeric IDs; older schemas are handled best-effort.
            }
        }
    }
}
