package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.adapter.repository.WechatAccountRepository;
import com.wechat.publisher.common.model.WechatAccount;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.WechatAccountService;
import com.wechat.publisher.trigger.http.req.SaveAccountRequest;
import com.wechat.publisher.trigger.http.resp.CoverMaterialResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 公众号账号服务实现。
 */
@Service
public class WechatAccountServiceImpl implements WechatAccountService {

    private final WechatAccountRepository repository;
    private final WechatDraftPort wechatDraftPort;

    public WechatAccountServiceImpl(WechatAccountRepository repository, WechatDraftPort wechatDraftPort) {
        this.repository = repository;
        this.wechatDraftPort = wechatDraftPort;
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
                UserIds.normalize(request.userId()),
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
    public List<WechatAccount> list(Long userId) {
        return repository.findByUserId(normalizeUserId(userId));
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

    @Override
    public WechatAccount requireAccount(Long userId, String id) {
        Long owner = normalizeUserId(userId);
        if (id != null && !id.isBlank()) {
            WechatAccount account = repository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("公众号账号不存在：" + id));
            if (!account.userId().equals(owner)) {
                throw new IllegalArgumentException("公众号账号不存在：" + id);
            }
            return account;
        }
        return repository.findByUserId(owner).stream()
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("请先保存公众号账号配置"));
    }

    @Override
    public void delete(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("公众号账号 ID 不能为空");
        }
        repository.findById(id).orElseThrow(() -> new IllegalArgumentException("公众号账号不存在：" + id));
        repository.deleteById(id);
    }

    @Override
    public CoverMaterialResponse uploadDefaultCover(Long userId, String accountId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("封面图片不能为空");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        if (!List.of("image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp").contains(contentType)) {
            throw new IllegalArgumentException("不支持的封面图片格式，仅支持 JPG、PNG、GIF、WebP");
        }
        WechatAccount account = requireAccount(userId, accountId);
        try {
            String mediaId = wechatDraftPort.uploadCoverMaterial(account, file.getInputStream(), file.getOriginalFilename(), contentType);
            WechatAccount updated = new WechatAccount(
                    account.id(),
                    account.userId(),
                    account.name(),
                    account.appId(),
                    account.appSecret(),
                    account.author(),
                    mediaId,
                    account.createdAt(),
                    Instant.now()
            );
            repository.save(updated);
            return new CoverMaterialResponse(mediaId, account.id());
        } catch (IOException exception) {
            throw new IllegalArgumentException("封面图片读取失败：" + exception.getMessage(), exception);
        }
    }

    private Long normalizeUserId(Long userId) {
        return UserIds.normalize(userId);
    }
}
