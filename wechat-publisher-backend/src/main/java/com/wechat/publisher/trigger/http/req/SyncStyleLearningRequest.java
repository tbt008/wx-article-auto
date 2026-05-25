package com.wechat.publisher.trigger.http.req;

import java.util.List;
import java.util.Map;

/**
 * 浏览器插件同步公众号文章样式学习结果。
 */
public record SyncStyleLearningRequest(
        String title,
        String sourceUrl,
        String markdown,
        String html,
        Map<String, Object> styleProfile,
        List<String> assets
) {
}
