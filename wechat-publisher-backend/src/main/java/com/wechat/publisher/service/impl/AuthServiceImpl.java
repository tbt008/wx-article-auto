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
import com.wechat.publisher.trigger.http.req.UpdateProfileRequest;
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
        String email = normalizeEmail(loginIdentifier(request));
        validateLogin(email, request.password());
        AppUser user = userRepository.findByUsername(email)
                .orElseThrow(() -> new IllegalArgumentException("用户名或密码错误"));
        if (!PasswordUtil.matches(request.password(), user.password())) {
            throw new IllegalArgumentException("用户名或密码错误");
        }
        return loginResponse(user);
    }

    @Override
    public LoginResponse register(RegisterRequest request) {
        validateRegister(request);
        String email = normalizeEmail(registerIdentifier(request));
        if (userRepository.findByUsername(email).isPresent()) {
            throw new IllegalArgumentException("邮箱已存在");
        }
        String displayName = request.displayName() == null || request.displayName().isBlank()
                ? email
                : request.displayName().trim();
        AppUser user = userRepository.create(email, email, PasswordUtil.sha256(request.password()), displayName, "USER");
        return loginResponse(user);
    }

    @Override
    public LoginResponse profile(Long userId) {
        AppUser user = requireUser(userId);
        return loginResponse(user);
    }

    @Override
    public LoginResponse session(String token) {
        if (!JwtUtil.verify(jwtProperties.getSecret(), token)) {
            throw new IllegalArgumentException("登录已过期，请重新登录");
        }
        Long userId = tokenUserId(token);
        String currentToken = tokenCache.get(userId)
                .orElseThrow(() -> new IllegalArgumentException("登录已过期，请重新登录"));
        if (!currentToken.equals(token)) {
            throw new IllegalArgumentException("登录已过期，请重新登录");
        }
        AppUser user = requireUser(userId);
        return new LoginResponse(token, user.id(), user.uuid(), user.username(), user.email(), user.displayName(), user.avatarUrl(), user.role());
    }

    @Override
    public LoginResponse updateProfile(Long userId, UpdateProfileRequest request) {
        AppUser current = requireUser(userId);
        String displayName = normalizeDisplayName(request.displayName(), current.username());
        String passwordHash = null;
        if (request.password() != null && !request.password().isBlank()) {
            validatePassword(request.password());
            passwordHash = PasswordUtil.sha256(request.password());
        }
        AppUser updated = userRepository.updateProfile(userId, displayName, "", passwordHash);
        return loginResponse(updated);
    }

    @Override
    public void logout(Long userId) {
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("用户 ID 不合法");
        }
        tokenCache.delete(userId);
    }

    private LoginResponse loginResponse(AppUser user) {
        String token = JwtUtil.create(jwtProperties.getSecret(), jwtProperties.getTtlMillis(), Map.of(
                "uid", user.id(),
                "username", user.username(),
                "email", user.email(),
                "role", user.role()
        ));
        tokenCache.save(user.id(), token, Duration.ofMillis(jwtProperties.getTtlMillis()));
        return new LoginResponse(token, user.id(), user.uuid(), user.username(), user.email(), user.displayName(), user.avatarUrl(), user.role());
    }

    private static void validateLogin(String email, String password) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("邮箱不能为空");
        }
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("密码不能为空");
        }
    }

    private static void validateRegister(RegisterRequest request) {
        String email = normalizeEmail(registerIdentifier(request));
        validateLogin(email, request.password());
        validateEmail(email);
        validatePassword(request.password());
        normalizeDisplayName(request.displayName(), email);
    }

    private AppUser requireUser(Long userId) {
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("用户 ID 不合法");
        }
        return userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private static void validatePassword(String password) {
        if (password.length() < 6) {
            throw new IllegalArgumentException("密码至少 6 个字符");
        }
        if (password.length() > 64) {
            throw new IllegalArgumentException("密码最多 64 个字符");
        }
    }

    private static String normalizeDisplayName(String displayName, String fallback) {
        String normalized = displayName == null || displayName.isBlank() ? fallback : displayName.trim();
        if (normalized.length() > 32) {
            throw new IllegalArgumentException("昵称最多 32 个字符");
        }
        return normalized;
    }

    private static String loginIdentifier(LoginRequest request) {
        return request.email() == null || request.email().isBlank() ? request.username() : request.email();
    }

    private static String registerIdentifier(RegisterRequest request) {
        return request.email() == null || request.email().isBlank() ? request.username() : request.email();
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    private static void validateEmail(String email) {
        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new IllegalArgumentException("请输入正确的邮箱格式");
        }
        if (email.length() > 128) {
            throw new IllegalArgumentException("邮箱最多 128 个字符");
        }
    }

    private static Long tokenUserId(String token) {
        Object uid = JwtUtil.payload(token).get("uid");
        if (uid instanceof Number number) {
            return number.longValue();
        }
        if (uid instanceof String value && !value.isBlank()) {
            return Long.parseLong(value);
        }
        throw new IllegalArgumentException("登录已过期，请重新登录");
    }

}
