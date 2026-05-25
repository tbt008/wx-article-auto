package com.wechat.publisher.service;

import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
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
}
