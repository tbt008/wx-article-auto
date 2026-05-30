package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.adapter.repository.WechatImageMaterialRepository;
import com.wechat.publisher.common.model.WechatAccount;
import com.wechat.publisher.common.model.WechatImageMaterial;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.WechatAccountService;
import com.wechat.publisher.service.WechatImageMaterialService;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 微信图片素材服务实现。图片只流式上传到微信，业务库只保存映射和探测状态。
 */
@Service
public class WechatImageMaterialServiceImpl implements WechatImageMaterialService {

    private static final List<String> ALLOWED_IMAGE_TYPES = List.of("image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp");

    private final WechatImageMaterialRepository repository;
    private final WechatAccountService accountService;
    private final WechatDraftPort wechatDraftPort;

    public WechatImageMaterialServiceImpl(
            WechatImageMaterialRepository repository,
            WechatAccountService accountService,
            WechatDraftPort wechatDraftPort
    ) {
        this.repository = repository;
        this.accountService = accountService;
        this.wechatDraftPort = wechatDraftPort;
    }

    @Override
    public WechatImageMaterial upload(Long userId, String accountId, String usageType, MultipartFile file) {
        Long owner = UserIds.normalize(userId);
        String normalizedUsage = normalizeUsageType(usageType);
        validateFile(file);
        WechatAccount account = accountService.requireAccount(owner, accountId);
        try {
            byte[] bytes = file.getBytes();
            String contentType = safeContentType(file);
            String mediaId = "";
            String wechatUrl = "";
            if ("cover".equals(normalizedUsage)) {
                mediaId = wechatDraftPort.uploadCoverMaterial(account, file.getInputStream(), file.getOriginalFilename(), contentType);
            } else {
                wechatUrl = wechatDraftPort.uploadContentImage(account, file.getInputStream(), file.getOriginalFilename(), contentType);
            }
            Instant now = Instant.now();
            WechatImageMaterial material = new WechatImageMaterial(
                    IdGenerator.next("wimg"),
                    owner,
                    account.id(),
                    normalizedUsage,
                    nullToEmpty(file.getOriginalFilename()),
                    contentType,
                    file.getSize(),
                    sha256(bytes),
                    mediaId,
                    wechatUrl,
                    "unchecked",
                    "等待浏览器真实加载探测",
                    now,
                    now
            );
            return repository.save(material);
        } catch (IOException exception) {
            throw new IllegalArgumentException("图片读取失败：" + exception.getMessage(), exception);
        }
    }

    @Override
    public List<WechatImageMaterial> list(Long userId, String accountId) {
        Long owner = UserIds.normalize(userId);
        WechatAccount account = accountService.requireAccount(owner, accountId);
        return repository.findByAccountId(owner, account.id());
    }

    @Override
    public WechatImageMaterial updateProbe(String materialId, String displayStatus, String probeMessage) {
        WechatImageMaterial current = repository.findById(materialId)
                .orElseThrow(() -> new IllegalArgumentException("微信图片素材不存在：" + materialId));
        WechatImageMaterial updated = new WechatImageMaterial(
                current.id(),
                current.userId(),
                current.accountId(),
                current.usageType(),
                current.originalName(),
                current.contentType(),
                current.sizeBytes(),
                current.sha256(),
                current.mediaId(),
                current.wechatUrl(),
                normalizeDisplayStatus(displayStatus),
                nullToEmpty(probeMessage),
                current.createdAt(),
                Instant.now()
        );
        return repository.save(updated);
    }

    @Override
    public void delete(String materialId) {
        if (materialId == null || materialId.isBlank()) {
            throw new IllegalArgumentException("微信图片素材 ID 不能为空");
        }
        repository.findById(materialId)
                .orElseThrow(() -> new IllegalArgumentException("微信图片素材不存在：" + materialId));
        repository.deleteById(materialId);
    }

    @Override
    public WechatDraftPort.MaterialContent preview(String materialId) {
        WechatImageMaterial material = repository.findById(materialId)
                .orElseThrow(() -> new IllegalArgumentException("微信图片素材不存在：" + materialId));
        if (material.mediaId() != null && !material.mediaId().isBlank()) {
            WechatAccount account = accountService.requireAccount(material.userId(), material.accountId());
            return wechatDraftPort.getMaterialContent(account, material.mediaId());
        }
        if (material.wechatUrl() != null && !material.wechatUrl().isBlank()) {
            return wechatDraftPort.getImageUrlContent(material.wechatUrl());
        }
        throw new IllegalArgumentException("微信图片素材缺少 media_id 和微信 URL，无法预览");
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("图片不能为空");
        }
        String contentType = safeContentType(file);
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("不支持的图片格式，仅支持 JPG、PNG、GIF、WebP");
        }
    }

    private String normalizeUsageType(String usageType) {
        if ("cover".equalsIgnoreCase(usageType)) return "cover";
        if (usageType == null || usageType.isBlank() || "content".equalsIgnoreCase(usageType)) return "content";
        throw new IllegalArgumentException("图片用途仅支持 content 或 cover");
    }

    private String normalizeDisplayStatus(String displayStatus) {
        if (displayStatus == null || displayStatus.isBlank()) return "unchecked";
        return displayStatus.length() > 32 ? displayStatus.substring(0, 32) : displayStatus;
    }

    private String safeContentType(MultipartFile file) {
        return file.getContentType() == null ? "" : file.getContentType().toLowerCase();
    }

    private String sha256(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("当前 JDK 不支持 SHA-256", exception);
        }
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }
}
