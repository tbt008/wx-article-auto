package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.WechatAccountRepository;
import com.example.demo.common.model.WechatAccount;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Repository;

/**
 * 内存版公众号账号仓储，适合 MVP 联调；上线前替换为数据库实现。
 */
@Repository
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
}
