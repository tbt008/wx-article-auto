package com.example.demo.common.model;

import java.time.Instant;

/**
 * 后台登录用户。当前版本使用明文密码便于本地验证，生产环境应迁移为 BCrypt。
 */
public record AppUser(
        String id,
        String username,
        String password,
        String displayName,
        String role,
        Instant createdAt
) {
}
