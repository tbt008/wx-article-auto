package com.example.demo.config;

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
            createTables();
            seedDefaults();
        } catch (Exception exception) {
            System.err.println("Database initialization skipped: " + exception.getMessage());
        }
    }

    private void createTables() {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS app_user (
                  id VARCHAR(64) PRIMARY KEY,
                  username VARCHAR(64) NOT NULL UNIQUE,
                  password VARCHAR(128) NOT NULL,
                  display_name VARCHAR(64) NOT NULL,
                  role VARCHAR(32) NOT NULL,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS article (
                  id VARCHAR(64) PRIMARY KEY,
                  title VARCHAR(255) NOT NULL,
                  digest VARCHAR(512) DEFAULT '',
                  markdown MEDIUMTEXT NOT NULL,
                  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
                  author VARCHAR(64) DEFAULT '',
                  template_id VARCHAR(64) DEFAULT '',
                  account_id VARCHAR(64) DEFAULT '',
                  source_url VARCHAR(1024) DEFAULT '',
                  style_template_id VARCHAR(64) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  published_at TIMESTAMP NULL,
                  INDEX idx_article_status (status),
                  INDEX idx_article_updated_at (updated_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        addColumnIfMissing("article", "source_url", "VARCHAR(1024) DEFAULT ''");
        addColumnIfMissing("article", "style_template_id", "VARCHAR(64) DEFAULT ''");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS wechat_account (
                  id VARCHAR(64) PRIMARY KEY,
                  name VARCHAR(128) NOT NULL,
                  app_id VARCHAR(128) DEFAULT '',
                  app_secret VARCHAR(255) DEFAULT '',
                  author VARCHAR(64) DEFAULT '',
                  default_thumb_media_id VARCHAR(255) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS article_template (
                  id VARCHAR(64) PRIMARY KEY,
                  name VARCHAR(128) NOT NULL,
                  theme_json JSON NOT NULL,
                  settings_json JSON NOT NULL,
                  default_template TINYINT(1) NOT NULL DEFAULT 0,
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_template_default (default_template)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS publish_record (
                  id VARCHAR(64) PRIMARY KEY,
                  article_id VARCHAR(64) DEFAULT '',
                  title VARCHAR(255) NOT NULL,
                  account_id VARCHAR(64) DEFAULT '',
                  template_id VARCHAR(64) DEFAULT '',
                  status VARCHAR(32) NOT NULL,
                  draft_media_id VARCHAR(255) DEFAULT '',
                  message VARCHAR(1024) DEFAULT '',
                  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_publish_article (article_id),
                  INDEX idx_publish_created_at (created_at)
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
                INSERT IGNORE INTO app_user (id, username, password, display_name, role)
                VALUES ('user_admin', 'admin', 'admin123', '管理员', 'ADMIN')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO change_log (id, version, title, content)
                VALUES ('log_001', '0.2.0', '公众号运营后台成型', '新增文章库、Agent 接口、公众号发布记录、模板和账号管理。')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO wechat_account (id, name, app_id, app_secret, author, default_thumb_media_id)
                VALUES ('acc_default', '默认模拟公众号', '', '', 'AI', '')
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO article_template (id, name, theme_json, settings_json, default_template)
                VALUES ('tpl_default', '默认排版模板', '{"primary":"#246bfe","text":"#1f2937"}', '{}', 1)
                """);
        jdbcTemplate.update("""
                INSERT IGNORE INTO system_setting (setting_key, setting_value)
                VALUES ('contact_author', '作者微信/邮箱可在这里配置。')
                """);
    }

    private void addColumnIfMissing(String table, String column, String definition) {
        try {
            jdbcTemplate.execute("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition);
        } catch (Exception ignored) {
            // Some MySQL versions do not support ADD COLUMN IF NOT EXISTS.
        }
    }
}
