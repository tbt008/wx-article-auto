package com.example.demo.trigger.http.resp;

/**
 * 草稿发布结果，mediaId 对应微信草稿箱返回的 media_id。
 */
public record PublishDraftResponse(
        String recordId,
        String mediaId,
        String status,
        String message,
        boolean mock
) {
}
