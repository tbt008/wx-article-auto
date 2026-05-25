package com.wechat.publisher.trigger.http.req;

import java.util.Map;

/**
 * 保存排版模板的请求，theme/settings 直接承载前端配置 JSON。
 */
public record SaveTemplateRequest(
        String id,
        String userId,
        String name,
        String description,
        Map<String, Object> theme,
        Map<String, Object> settings,
        boolean defaultTemplate
) {
}
