package com.example.demo.service.impl;

import com.example.demo.adapter.repository.ArticleTemplateRepository;
import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.util.IdGenerator;
import com.example.demo.service.ArticleTemplateService;
import com.example.demo.trigger.http.req.SaveTemplateRequest;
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
                request.name(),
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
    public ArticleTemplate requireTemplate(String id) {
        if (id != null && !id.isBlank()) {
            return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("排版模板不存在：" + id));
        }
        return repository.findDefault()
                .or(() -> repository.findAll().stream().findFirst())
                .orElseThrow(() -> new IllegalArgumentException("请先保存排版模板"));
    }
}
