package com.example.demo.adapter.repository;

import com.example.demo.common.model.ChangeLog;
import java.util.List;

/**
 * 更新日志仓储端口。
 */
public interface ChangeLogRepository {

    List<ChangeLog> findRecent();
}
