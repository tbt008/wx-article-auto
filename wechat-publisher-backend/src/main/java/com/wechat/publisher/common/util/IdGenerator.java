package com.wechat.publisher.common.util;

import java.util.UUID;

/**
 * 生成业务对象 ID，先用 UUID 保证本地 MVP 不依赖数据库自增能力。
 */
public final class IdGenerator {

    private IdGenerator() {
    }

    /**
     * 生成带业务前缀的短 ID。
     *
     * @param prefix 业务前缀
     * @return 带前缀 ID
     */
    public static String next(String prefix) {
        return prefix + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }
}
