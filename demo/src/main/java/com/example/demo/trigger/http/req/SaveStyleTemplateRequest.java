package com.example.demo.trigger.http.req;

import java.util.Map;

/**
 * 保存样式学习模板请求。
 */
public record SaveStyleTemplateRequest(
        String name,
        String sourceUrl,
        Map<String, Object> styleProfile,
        Map<String, Object> settings
) {
}
