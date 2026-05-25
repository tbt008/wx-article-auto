package com.wechat.publisher.trigger.http.resp;

/**
 * 草稿发布结果。能返回该对象表示微信草稿接口已经真实成功。
 */
public record PublishDraftResponse(
        String recordId,
        String mediaId,
        String status,
        String message
) {
}
