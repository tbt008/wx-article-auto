package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.cache.AuthTokenCache;
import com.wechat.publisher.adapter.repository.AppUserRepository;
import com.wechat.publisher.common.model.AppUser;
import com.wechat.publisher.common.util.JwtUtil;
import com.wechat.publisher.common.util.PasswordUtil;
import com.wechat.publisher.config.JwtProperties;
import com.wechat.publisher.service.AuthService;
import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
import com.wechat.publisher.trigger.http.resp.LoginResponse;
import java.time.Duration;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * 登录注册服务实现。参考 redbookend 的做法，使用 JWT 承载身份，并将当前有效 token 写入缓存。
 */
@Service
public class AuthServiceImpl implements AuthService {

    private final AppUserRepository userRepository;
    private final AuthTokenCache tokenCache;
    private final JwtProperties jwtProperties;

    public AuthServiceImpl(AppUserRepository userRepository, AuthTokenCache tokenCache, JwtProperties jwtProperties) {
        this.userRepository = userRepository;
        this.tokenCache = tokenCache;
        this.jwtProperties = jwtProperties;
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        validateLogin(request.username(), request.password());
        AppUser user = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new IllegalArgumentException("用户名或密码错误"));
        if (!PasswordUtil.matches(request.password(), user.password())) {
            throw new IllegalArgumentException("用户名或密码错误");
        }
        return loginResponse(user);
    }

    @Override
    public LoginResponse register(RegisterRequest request) {
        validateRegister(request);
        String username = request.username().trim();
        if (userRepository.findByUsername(username).isPresent()) {
            throw new IllegalArgumentException("用户名已存在");
        }
        String displayName = request.displayName() == null || request.displayName().isBlank()
                ? username
                : request.displayName().trim();
        AppUser user = userRepository.create(username, PasswordUtil.sha256(request.password()), displayName, "USER");
        return loginResponse(user);
    }

    private LoginResponse loginResponse(AppUser user) {
        String token = JwtUtil.create(jwtProperties.getSecret(), jwtProperties.getTtlMillis(), Map.of(
                "uid", user.id(),
                "username", user.username(),
                "role", user.role()
        ));
        tokenCache.save(user.id(), token, Duration.ofMillis(jwtProperties.getTtlMillis()));
        return new LoginResponse(token, user.id(), user.username(), user.displayName(), user.role());
    }

    private static void validateLogin(String username, String password) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("用户名不能为空");
        }
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("密码不能为空");
        }
    }

    private static void validateRegister(RegisterRequest request) {
        validateLogin(request.username(), request.password());
        if (request.username().trim().length() < 3) {
            throw new IllegalArgumentException("用户名至少 3 个字符");
        }
        if (request.password().length() < 6) {
            throw new IllegalArgumentException("密码至少 6 个字符");
        }
    }
}
