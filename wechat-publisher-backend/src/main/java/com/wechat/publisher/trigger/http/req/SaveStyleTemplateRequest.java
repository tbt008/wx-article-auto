package com.wechat.publisher.trigger.http.req;

import java.util.Map;

/**
 * 保存样式复制模板请求。
 */
public record SaveStyleTemplateRequest(
        String name,
        String sourceUrl,
        Map<String, Object> styleProfile,
        Map<String, Object> settings
) {
}
