package com.wechat.publisher.trigger.http.resp;

import com.wechat.publisher.common.model.WechatImageMaterial;

/**
 * 微信图片素材响应，前端根据 previewUrl/wechatUrl 做显示探测和降级。
 */
public record WechatImageMaterialResponse(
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
        String previewUrl,
        String displayStatus,
        String probeMessage,
        String createdAt,
        String updatedAt
) {

    /**
     * 将领域模型转换为前端响应。
     *
     * @param material 素材映射
     * @return 响应对象
     */
    public static WechatImageMaterialResponse from(WechatImageMaterial material) {
        return new WechatImageMaterialResponse(
                material.id(),
                material.userId(),
                material.accountId(),
                material.usageType(),
                material.originalName(),
                material.contentType(),
                material.sizeBytes(),
                material.sha256(),
                material.mediaId(),
                material.wechatUrl(),
                "/api/wechat-images/" + material.id() + "/preview",
                material.displayStatus(),
                material.probeMessage(),
                material.createdAt().toString(),
                material.updatedAt().toString()
        );
    }
}
