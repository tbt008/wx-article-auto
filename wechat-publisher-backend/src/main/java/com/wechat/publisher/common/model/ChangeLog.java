package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 产品更新日志，用于后台展示版本演进。
 */
public record ChangeLog(String id, String version, String title, String content, Instant createdAt) {
}
