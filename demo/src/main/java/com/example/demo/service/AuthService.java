package com.example.demo.service;

import com.example.demo.trigger.http.req.LoginRequest;
import com.example.demo.trigger.http.resp.LoginResponse;

/**
 * 后台登录服务。
 */
public interface AuthService {

    LoginResponse login(LoginRequest request);
}
