package com.example.demo.service.impl;

import com.example.demo.adapter.repository.AppUserRepository;
import com.example.demo.common.model.AppUser;
import com.example.demo.service.AuthService;
import com.example.demo.trigger.http.req.LoginRequest;
import com.example.demo.trigger.http.resp.LoginResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.stereotype.Service;

/**
 * 登录服务实现。MVP 以数据库用户校验为主，token 用轻量字符串承载登录态。
 */
@Service
public class AuthServiceImpl implements AuthService {

    private final AppUserRepository userRepository;

    public AuthServiceImpl(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        AppUser user = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new IllegalArgumentException("用户名或密码错误"));
        if (!user.password().equals(request.password())) {
            throw new IllegalArgumentException("用户名或密码错误");
        }
        String rawToken = user.username() + ":" + System.currentTimeMillis();
        String token = Base64.getUrlEncoder().encodeToString(rawToken.getBytes(StandardCharsets.UTF_8));
        return new LoginResponse(token, user.username(), user.displayName(), user.role());
    }
}
