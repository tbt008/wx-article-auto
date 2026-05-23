package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.PublishRecordRepository;
import com.example.demo.common.model.PublishRecord;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Repository;

/**
 * 内存版发布记录仓储，帮助前端立即查看最近发布结果。
 */
@Repository
public class InMemoryPublishRecordRepository implements PublishRecordRepository {

    private final ConcurrentHashMap<String, PublishRecord> records = new ConcurrentHashMap<>();

    @Override
    public PublishRecord save(PublishRecord record) {
        records.put(record.id(), record);
        return record;
    }

    @Override
    public List<PublishRecord> findRecent() {
        return records.values().stream()
                .sorted(Comparator.comparing(PublishRecord::createdAt).reversed())
                .limit(50)
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }
}
