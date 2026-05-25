package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.AppUser;
import java.util.Optional;

/**
 * 后台用户仓储端口。
 */
public interface AppUserRepository {

    /**
     * 根据用户名查找用户，用于登录和注册重名校验。
     *
     * @param username 登录用户名
     * @return 命中的用户
     */
    Optional<AppUser> findByUsername(String username);

    /**
     * 创建后台用户。
     *
     * @param username 登录用户名
     * @param passwordHash 已加密或摘要后的密码
     * @param displayName 前端展示名
     * @param role 用户角色
     * @return 新创建的用户
     */
    AppUser create(String username, String passwordHash, String displayName, String role);
}
