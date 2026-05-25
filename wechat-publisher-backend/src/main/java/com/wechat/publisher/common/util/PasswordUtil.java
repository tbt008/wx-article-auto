package com.wechat.publisher.common.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * 密码摘要工具。保留明文匹配兼容旧本地默认账号，新注册用户统一保存 SHA-256 摘要。
 */
public final class PasswordUtil {

    private PasswordUtil() {
    }

    public static String sha256(String rawPassword) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return "sha256:" + HexFormat.of().formatHex(digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("密码摘要生成失败", exception);
        }
    }

    public static boolean matches(String rawPassword, String storedPassword) {
        if (storedPassword == null) {
            return false;
        }
        if (storedPassword.startsWith("sha256:")) {
            return sha256(rawPassword).equals(storedPassword);
        }
        return storedPassword.equals(rawPassword);
    }
}
