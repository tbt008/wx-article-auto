package com.wechat.publisher.common.model;

import java.util.List;
import java.util.Map;

/**
 * 公众号链接解析与样式学习结果。
 */
public record StyleLearningResult(
        String title,
        String markdown,
        String html,
        Map<String, Object> styleProfile,
        List<String> assets,
        List<String> warnings
) {
}
