package com.wechat.publisher.service;

import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
import com.wechat.publisher.trigger.http.req.UpdateProfileRequest;
import com.wechat.publisher.trigger.http.resp.LoginResponse;

/**
 * 后台登录服务。
 */
public interface AuthService {

    /**
     * 用户名密码登录，成功后签发 JWT 并刷新缓存中的当前 token。
     *
     * @param request 登录请求
     * @return 登录用户与 token
     */
    LoginResponse login(LoginRequest request);

    /**
     * 创建新用户并自动登录。
     *
     * @param request 注册请求
     * @return 新用户登录信息
     */
    LoginResponse register(RegisterRequest request);

    /**
     * 读取当前用户资料并刷新返回结构。
     *
     * @param userId 用户主键
     * @return 用户资料
     */
    LoginResponse profile(Long userId);

    /**
     * 使用请求头中的 JWT 恢复当前登录用户。
     *
     * @param token JWT 字符串
     * @return 登录用户与当前 token
     */
    LoginResponse session(String token);

    /**
     * 更新当前用户资料，可单独修改昵称，也可同时重置密码。
     *
     * @param userId 用户主键
     * @param request 更新请求
     * @return 更新后的用户资料和新 token
     */
    LoginResponse updateProfile(Long userId, UpdateProfileRequest request);

    /**
     * 退出登录并清理服务端 token 缓存。
     *
     * @param userId 用户主键
     */
    void logout(Long userId);
}
