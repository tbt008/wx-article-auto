package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.ArticleTemplateRepository;
import com.example.demo.common.model.ArticleTemplate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Repository;

/**
 * 内存版模板仓储。保存默认模板时会自动取消其他模板默认状态。
 */
@Repository
@Primary
public class InMemoryArticleTemplateRepository implements ArticleTemplateRepository {

    private final ConcurrentHashMap<String, ArticleTemplate> templates = new ConcurrentHashMap<>();

    @Override
    public ArticleTemplate save(ArticleTemplate template) {
        if (template.defaultTemplate()) {
            templates.replaceAll((id, existing) -> new ArticleTemplate(
                    existing.id(),
                    existing.name(),
                    existing.theme(),
                    existing.settings(),
                    false,
                    existing.createdAt(),
                    existing.updatedAt()
            ));
        }
        templates.put(template.id(), template);
        return template;
    }

    @Override
    public Optional<ArticleTemplate> findById(String id) {
        return Optional.ofNullable(templates.get(id));
    }

    @Override
    public List<ArticleTemplate> findAll() {
        return templates.values().stream()
                .sorted(Comparator.comparing(ArticleTemplate::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public Optional<ArticleTemplate> findDefault() {
        return templates.values().stream().filter(ArticleTemplate::defaultTemplate).findFirst();
    }
}
