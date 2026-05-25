package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.repository.ArticleTemplateRepository;
import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.ArticleTemplateService;
import com.wechat.publisher.trigger.http.req.SaveTemplateRequest;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * 排版模板服务实现。
 */
@Service
public class ArticleTemplateServiceImpl implements ArticleTemplateService {

    private final ArticleTemplateRepository repository;

    public ArticleTemplateServiceImpl(ArticleTemplateRepository repository) {
        this.repository = repository;
    }

    @Override
    public ArticleTemplate save(SaveTemplateRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException("模板名称不能为空");
        }
        Instant now = Instant.now();
        ArticleTemplate existing = request.id() == null || request.id().isBlank()
                ? null
                : repository.findById(request.id()).orElse(null);
        ArticleTemplate template = new ArticleTemplate(
                existing == null ? IdGenerator.next("tpl") : existing.id(),
                UserIds.normalize(request.userId()),
                request.name(),
                request.description() == null ? "" : request.description(),
                request.theme() == null ? Map.of() : request.theme(),
                request.settings() == null ? Map.of() : request.settings(),
                request.defaultTemplate(),
                existing == null ? now : existing.createdAt(),
                now
        );
        return repository.save(template);
    }

    @Override
    public List<ArticleTemplate> list() {
        return repository.findAll();
    }

    @Override
    public List<ArticleTemplate> list(Long userId) {
        return repository.findByUserId(normalizeUserId(userId));
    }

    @Override
    public ArticleTemplate requireTemplate(String id) {
        if (id != null && !id.isBlank()) {
            return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("排版模板不存在：" + id));
        }
        return repository.findDefault()
                .or(() -> repository.findAll().stream().findFirst())
                .orElseThrow(() -> new IllegalArgumentException("请先保存排版模板"));
    }

    @Override
    public void delete(String id) {
        ArticleTemplate template = requireTemplate(id);
        if (template.defaultTemplate()) {
            throw new IllegalArgumentException("默认模板不能删除，请先设置其他模板为默认");
        }
        repository.deleteById(template.id());
    }

    private Long normalizeUserId(Long userId) {
        return UserIds.normalize(userId);
    }
}
