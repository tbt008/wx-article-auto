package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 后台登录用户。密码字段保存加盐或摘要后的结果，不在接口层返回。
 */
public record AppUser(
        Long id,
        String uuid,
        String username,
        String email,
        String password,
        String displayName,
        String avatarUrl,
        String role,
        Instant createdAt
) {
}
