package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.WechatAccountRepository;
import com.wechat.publisher.common.model.WechatAccount;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Repository;

/**
 * 内存版公众号账号仓储，适合 MVP 联调；上线前替换为数据库实现。
 */
@Repository
@Profile("in-memory")
public class InMemoryWechatAccountRepository implements WechatAccountRepository {

    private final ConcurrentHashMap<String, WechatAccount> accounts = new ConcurrentHashMap<>();

    @Override
    public WechatAccount save(WechatAccount account) {
        accounts.put(account.id(), account);
        return account;
    }

    @Override
    public Optional<WechatAccount> findById(String id) {
        return Optional.ofNullable(accounts.get(id));
    }

    @Override
    public List<WechatAccount> findAll() {
        return accounts.values().stream()
                .sorted(Comparator.comparing(WechatAccount::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public List<WechatAccount> findByUserId(Long userId) {
        return accounts.values().stream()
                .filter(account -> account.userId().equals(userId))
                .sorted(Comparator.comparing(WechatAccount::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public Optional<WechatAccount> findFirstByUserId(Long userId) {
        return findByUserId(userId).stream().findFirst();
    }

    @Override
    public void deleteById(String id) {
        accounts.remove(id);
    }
}
