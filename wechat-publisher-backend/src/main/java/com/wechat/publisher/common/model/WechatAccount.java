package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 公众号账号配置。MVP 使用内存仓储保存，后续可平滑替换成 MySQL 加密存储。
 */
public record WechatAccount(
        String id,
        Long userId,
        String name,
        String appId,
        String appSecret,
        String author,
        String defaultThumbMediaId,
        Instant createdAt,
        Instant updatedAt
) {
}
