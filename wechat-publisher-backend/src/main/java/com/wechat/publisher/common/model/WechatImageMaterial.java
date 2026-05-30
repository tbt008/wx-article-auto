package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 微信图片素材映射。图片文件不落业务 OSS，只记录微信返回的 URL/media_id 与前端探测状态。
 */
public record WechatImageMaterial(
        String id,
        Long userId,
        String accountId,
        String usageType,
        String originalName,
        String contentType,
        long sizeBytes,
        String sha256,
        String mediaId,
        String wechatUrl,
        String displayStatus,
        String probeMessage,
        Instant createdAt,
        Instant updatedAt
) {
}
