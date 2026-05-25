package com.wechat.publisher.infrastructure.adapter.repository;

import com.wechat.publisher.adapter.repository.ArticleTemplateRepository;
import com.wechat.publisher.common.model.ArticleTemplate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Repository;

/**
 * 内存版模板仓储。保存默认模板时会自动取消其他模板默认状态。
 */
@Repository
@Profile("in-memory")
public class InMemoryArticleTemplateRepository implements ArticleTemplateRepository {

    private final ConcurrentHashMap<String, ArticleTemplate> templates = new ConcurrentHashMap<>();

    @Override
    public ArticleTemplate save(ArticleTemplate template) {
        if (template.defaultTemplate()) {
            templates.replaceAll((id, existing) -> new ArticleTemplate(
                    existing.id(),
                    existing.userId(),
                    existing.name(),
                    existing.description(),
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
    public List<ArticleTemplate> findByUserId(Long userId) {
        Long owner = userId == null ? 1L : userId;
        return templates.values().stream()
                .filter(template -> template.userId().equals(owner))
                .sorted(Comparator.comparing(ArticleTemplate::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public Optional<ArticleTemplate> findDefault() {
        return templates.values().stream().filter(ArticleTemplate::defaultTemplate).findFirst();
    }

    @Override
    public void deleteById(String id) {
        templates.remove(id);
    }
}
