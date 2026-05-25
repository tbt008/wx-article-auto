package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.ChangeLog;
import java.util.List;

/**
 * 更新日志仓储端口。
 */
public interface ChangeLogRepository {

    List<ChangeLog> findRecent();
}
