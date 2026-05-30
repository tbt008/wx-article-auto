package com.wechat.publisher.adapter.repository;

import java.util.Optional;

/**
 * 系统设置仓储端口，按 key-value 方式读写全局配置。
 */
public interface SystemSettingRepository {

    /**
     * 查询设置值。
     *
     * @param key 设置键
     * @return 设置值，不存在时为空
     */
    Optional<String> findValue(String key);

    /**
     * 保存设置值；同一个 key 多次保存时覆盖旧值。
     *
     * @param key   设置键
     * @param value 设置值
     */
    void saveValue(String key, String value);
}
