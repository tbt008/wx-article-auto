package com.wechat.publisher.trigger.http.resp;

/**
 * 微信封面永久素材上传结果。
 *
 * @param mediaId 微信永久素材 media_id
 * @param accountId 公众号账号 ID
 */
public record CoverMaterialResponse(String mediaId, String accountId) {
}
