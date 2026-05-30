package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.WechatImageMaterialRepository;
import com.wechat.publisher.common.model.WechatImageMaterial;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Repository;

/**
 * 内存版微信图片素材映射仓储，便于本地无数据库环境联调图片上传流程。
 */
@Repository
@Profile("in-memory")
public class InMemoryWechatImageMaterialRepository implements WechatImageMaterialRepository {

    private final ConcurrentHashMap<String, WechatImageMaterial> materials = new ConcurrentHashMap<>();

    @Override
    public WechatImageMaterial save(WechatImageMaterial material) {
        materials.put(material.id(), material);
        return material;
    }

    @Override
    public Optional<WechatImageMaterial> findById(String id) {
        return Optional.ofNullable(materials.get(id));
    }

    @Override
    public List<WechatImageMaterial> findByAccountId(Long userId, String accountId) {
        return materials.values().stream()
                .filter(material -> material.userId().equals(userId) && material.accountId().equals(accountId))
                .sorted(Comparator.comparing(WechatImageMaterial::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public void deleteById(String id) {
        materials.remove(id);
    }

    @Override
    public void deleteByAccountId(String accountId) {
        materials.values().removeIf(material -> material.accountId().equals(accountId));
    }
}
