package com.wechat.publisher.common.util;

import java.util.Map;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * JSON 工具，集中处理模板配置的 Map 与 JSON 字符串转换。
 */
public final class JsonUtil {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {
    };

    private JsonUtil() {
    }

    public static String toJson(Map<String, Object> value) {
        try {
            return OBJECT_MAPPER.writeValueAsString(value == null ? Map.of() : value);
        } catch (Exception exception) {
            throw new IllegalArgumentException("JSON 序列化失败", exception);
        }
    }

    public static Map<String, Object> toMap(String value) {
        try {
            if (value == null || value.isBlank()) {
                return Map.of();
            }
            return OBJECT_MAPPER.readValue(value, MAP_TYPE);
        } catch (Exception exception) {
            throw new IllegalArgumentException("JSON 解析失败", exception);
        }
    }
}
