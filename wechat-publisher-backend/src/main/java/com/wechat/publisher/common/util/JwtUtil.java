package com.wechat.publisher.common.util;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * 轻量 JWT 工具，使用 HS256 生成和校验 token，避免认证逻辑继续使用不可校验的 Base64 字符串。
 */
public final class JwtUtil {

    private JwtUtil() {
    }

    public static String create(String secret, long ttlMillis, Map<String, Object> claims) {
        long nowSeconds = Instant.now().getEpochSecond();
        Map<String, Object> payload = new LinkedHashMap<>(claims);
        payload.put("iat", nowSeconds);
        payload.put("exp", nowSeconds + Math.max(1, ttlMillis / 1000));
        String header = base64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        String body = base64Url(JsonUtil.toJson(payload).getBytes(StandardCharsets.UTF_8));
        String signature = sign(secret, header + "." + body);
        return header + "." + body + "." + signature;
    }

    public static boolean verify(String secret, String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return false;
        }
        String expected = sign(secret, parts[0] + "." + parts[1]);
        if (!constantTimeEquals(expected, parts[2])) {
            return false;
        }
        Object exp = payload(token).get("exp");
        if (!(exp instanceof Number number)) {
            return false;
        }
        return number.longValue() > Instant.now().getEpochSecond();
    }

    public static Map<String, Object> payload(String token) {
        if (token == null || token.isBlank()) {
            return Map.of();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return Map.of();
        }
        try {
            String json = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            return JsonUtil.toMap(json);
        } catch (Exception ignored) {
            return Map.of();
        }
    }

    private static String sign(String secret, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return base64Url(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("JWT 签名失败", exception);
        }
    }

    private static String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static boolean constantTimeEquals(String left, String right) {
        if (left == null || right == null) {
            return false;
        }
        byte[] leftBytes = left.getBytes(StandardCharsets.UTF_8);
        byte[] rightBytes = right.getBytes(StandardCharsets.UTF_8);
        if (leftBytes.length != rightBytes.length) {
            return false;
        }
        int result = 0;
        for (int i = 0; i < leftBytes.length; i++) {
            result |= leftBytes[i] ^ rightBytes[i];
        }
        return result == 0;
    }
}
