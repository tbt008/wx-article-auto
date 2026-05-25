package com.wechat.publisher.common.util;

/**
 * Keeps the default login username and seeded owner id pointing at the same data.
 */
public final class UserIds {

    public static final Long DEFAULT_USER_ID = 1L;

    private UserIds() {
    }

    public static Long normalize(Long userId) {
        if (userId == null || userId <= 0) {
            return DEFAULT_USER_ID;
        }
        return userId;
    }

    public static Long normalize(String userId) {
        if (userId == null || userId.isBlank()) {
            return DEFAULT_USER_ID;
        }
        try {
            return normalize(Long.parseLong(userId.trim()));
        } catch (NumberFormatException ignored) {
            return DEFAULT_USER_ID;
        }
    }
}
