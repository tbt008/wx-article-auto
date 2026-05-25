package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.PublishRecordRepository;
import com.wechat.publisher.common.model.PublishRecord;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Repository;

/**
 * 内存版发布记录仓储，帮助前端立即查看最近发布结果。
 */
@Repository
@Profile("in-memory")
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

    @Override
    public List<PublishRecord> findRecentByUserId(Long userId) {
        return records.values().stream()
                .filter(record -> record.userId().equals(userId))
                .sorted(Comparator.comparing(PublishRecord::createdAt).reversed())
                .limit(50)
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public void deleteById(String id) {
        records.remove(id);
    }
}
