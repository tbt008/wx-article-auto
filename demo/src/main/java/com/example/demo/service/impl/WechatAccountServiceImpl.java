package com.example.demo.service.impl;

import com.example.demo.adapter.repository.WechatAccountRepository;
import com.example.demo.common.model.WechatAccount;
import com.example.demo.common.util.IdGenerator;
import com.example.demo.service.WechatAccountService;
import com.example.demo.trigger.http.req.SaveAccountRequest;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * 公众号账号服务实现。
 */
@Service
public class WechatAccountServiceImpl implements WechatAccountService {

    private final WechatAccountRepository repository;

    public WechatAccountServiceImpl(WechatAccountRepository repository) {
        this.repository = repository;
    }

    @Override
    public WechatAccount save(SaveAccountRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException("公众号名称不能为空");
        }
        Instant now = Instant.now();
        WechatAccount existing = request.id() == null || request.id().isBlank()
                ? null
                : repository.findById(request.id()).orElse(null);
        String id = existing == null ? IdGenerator.next("acc") : existing.id();
        String appSecret = request.appSecret() == null || request.appSecret().isBlank()
                ? existing == null ? "" : existing.appSecret()
                : request.appSecret();
        WechatAccount account = new WechatAccount(
                id,
                request.name(),
                request.appId(),
                appSecret,
                request.author(),
                request.defaultThumbMediaId(),
                existing == null ? now : existing.createdAt(),
                now
        );
        return repository.save(account);
    }

    @Override
    public List<WechatAccount> list() {
        return repository.findAll();
    }

    @Override
    public WechatAccount requireAccount(String id) {
        if (id != null && !id.isBlank()) {
            return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("公众号账号不存在：" + id));
        }
        return repository.findAll().stream()
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("请先保存公众号账号配置"));
    }
}
