package com.example.demo.adapter.repository;

import com.example.demo.common.model.PublishRecord;
import java.util.List;

/**
 * 发布记录仓储端口。
 */
public interface PublishRecordRepository {

    /**
     * 保存发布记录。
     *
     * @param record 发布记录
     * @return 保存后的记录
     */
    PublishRecord save(PublishRecord record);

    /**
     * 查询最近发布记录。
     *
     * @return 记录列表
     */
    List<PublishRecord> findRecent();
}
