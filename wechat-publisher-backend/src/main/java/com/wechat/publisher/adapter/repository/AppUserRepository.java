package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.AppUser;
import java.util.Optional;

/**
 * 后台用户仓储端口。
 */
public interface AppUserRepository {

    /**
     * 根据登录标识查找用户，用于登录和注册重名校验。
     *
     * @param username 登录标识，优先为邮箱
     * @return 命中的用户
     */
    Optional<AppUser> findByUsername(String username);

    /**
     * 根据用户主键查找用户，用于个人资料读取和更新后的回显。
     *
     * @param id 用户主键
     * @return 命中的用户
     */
    Optional<AppUser> findById(Long id);

    /**
     * 创建后台用户。
     *
     * @param username 登录标识，优先为邮箱
     * @param email 邮箱地址
     * @param passwordHash 已加密或摘要后的密码
     * @param displayName 前端展示名
     * @param role 用户角色
     * @return 新创建的用户
     */
    AppUser create(String username, String email, String passwordHash, String displayName, String role);

    /**
     * 更新用户可编辑资料。
     *
     * @param id 用户主键
     * @param displayName 展示名称
     * @param avatarUrl 头像地址
     * @param passwordHash 新密码摘要，为空时保持原密码
     * @return 更新后的用户
     */
    AppUser updateProfile(Long id, String displayName, String avatarUrl, String passwordHash);
}
