package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.SystemSettingRepository;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Repository;

/**
 * 内存版系统设置仓储，供测试和 in-memory profile 使用。
 */
@Repository
@Profile("in-memory")
public class InMemorySystemSettingRepository implements SystemSettingRepository {

    private final ConcurrentHashMap<String, String> settings = new ConcurrentHashMap<>();

    @Override
    public Optional<String> findValue(String key) {
        return Optional.ofNullable(settings.get(key));
    }

    @Override
    public void saveValue(String key, String value) {
        settings.put(key, value == null ? "" : value);
    }
}
