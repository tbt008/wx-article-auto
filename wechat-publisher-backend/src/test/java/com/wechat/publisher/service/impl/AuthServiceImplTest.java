package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.cache.AuthTokenCache;
import com.wechat.publisher.adapter.repository.AppUserRepository;
import com.wechat.publisher.common.model.AppUser;
import com.wechat.publisher.common.util.PasswordUtil;
import com.wechat.publisher.config.JwtProperties;
import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
import com.wechat.publisher.trigger.http.req.UpdateProfileRequest;
import com.wechat.publisher.trigger.http.resp.LoginResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class AuthServiceImplTest {

    @Test
    void loginUsesEmailIdentifier() {
        StubAppUserRepository repository = new StubAppUserRepository();
        NoopAuthTokenCache tokenCache = new NoopAuthTokenCache();
        AuthServiceImpl service = new AuthServiceImpl(repository, tokenCache, jwtProperties());

        LoginResponse response = service.login(new LoginRequest("star@example.com", null, "secret123"));

        assertThat(response.email()).isEqualTo("star@example.com");
        assertThat(repository.lastLookup).isEqualTo("star@example.com");
        assertThat(tokenCache.get(response.id())).contains(response.token());
    }

    @Test
    void sessionRestoresUserFromCurrentJwt() {
        StubAppUserRepository repository = new StubAppUserRepository();
        NoopAuthTokenCache tokenCache = new NoopAuthTokenCache();
        AuthServiceImpl service = new AuthServiceImpl(repository, tokenCache, jwtProperties());
        LoginResponse login = service.login(new LoginRequest("star@example.com", null, "secret123"));

        LoginResponse session = service.session(login.token());

        assertThat(session.id()).isEqualTo(login.id());
        assertThat(session.token()).isEqualTo(login.token());
        assertThat(session.email()).isEqualTo("star@example.com");
    }

    @Test
    void registerCreatesUserWithNormalizedEmail() {
        StubAppUserRepository repository = new StubAppUserRepository(Optional.empty());
        AuthServiceImpl service = new AuthServiceImpl(repository, new NoopAuthTokenCache(), jwtProperties());

        LoginResponse response = service.register(new RegisterRequest("NewUser@Example.COM ", null, "secret123", "新用户"));

        assertThat(response.username()).isEqualTo("newuser@example.com");
        assertThat(response.email()).isEqualTo("newuser@example.com");
        assertThat(repository.createdEmail).isEqualTo("newuser@example.com");
    }

    @Test
    void updateProfileClearsAvatarUrlAndReturnsProfile() {
        StubAppUserRepository repository = new StubAppUserRepository();
        AuthServiceImpl service = new AuthServiceImpl(repository, new NoopAuthTokenCache(), jwtProperties());

        LoginResponse response = service.updateProfile(
                1L,
                new UpdateProfileRequest("链式前向星", "")
        );

        assertThat(response.displayName()).isEqualTo("链式前向星");
        assertThat(response.avatarUrl()).isEmpty();
        assertThat(repository.savedAvatarUrl).isEmpty();
    }

    private static JwtProperties jwtProperties() {
        JwtProperties properties = new JwtProperties();
        properties.setSecret("0123456789abcdef0123456789abcdef");
        properties.setTtlMillis(3_600_000);
        return properties;
    }

    private static final class StubAppUserRepository implements AppUserRepository {
        private final AppUser current = new AppUser(
                1L,
                "user-uuid",
                "star@example.com",
                "star@example.com",
                PasswordUtil.sha256("secret123"),
                "旧昵称",
                "",
                "USER",
                Instant.now()
        );
        private final Optional<AppUser> lookupResult;
        private String lastLookup;
        private String createdEmail;
        private String savedAvatarUrl;

        private StubAppUserRepository() {
            this.lookupResult = Optional.of(current);
        }

        private StubAppUserRepository(Optional<AppUser> lookupResult) {
            this.lookupResult = lookupResult;
        }

        @Override
        public Optional<AppUser> findByUsername(String username) {
            this.lastLookup = username;
            return lookupResult;
        }

        @Override
        public Optional<AppUser> findById(Long id) {
            return Optional.of(current);
        }

        @Override
        public AppUser create(String username, String email, String passwordHash, String displayName, String role) {
            this.createdEmail = email;
            return new AppUser(
                    2L,
                    "new-user-uuid",
                    username,
                    email,
                    passwordHash,
                    displayName,
                    "",
                    role,
                    Instant.now()
            );
        }

        @Override
        public AppUser updateProfile(Long id, String displayName, String avatarUrl, String passwordHash) {
            this.savedAvatarUrl = avatarUrl;
            return new AppUser(
                    id,
                    current.uuid(),
                    current.username(),
                    current.email(),
                    passwordHash == null ? current.password() : passwordHash,
                    displayName,
                    avatarUrl,
                    current.role(),
                    current.createdAt()
            );
        }
    }

    private static final class NoopAuthTokenCache implements AuthTokenCache {
        private Long userId;
        private String token;

        @Override
        public void save(Long userId, String token, Duration ttl) {
            this.userId = userId;
            this.token = token;
        }

        @Override
        public Optional<String> get(Long userId) {
            return this.userId != null && this.userId.equals(userId) ? Optional.ofNullable(token) : Optional.empty();
        }

        @Override
        public void delete(Long userId) {
            if (this.userId != null && this.userId.equals(userId)) {
                this.userId = null;
                this.token = null;
            }
        }
    }
}
