package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.repository.ArticleRepository;
import com.wechat.publisher.common.model.Article;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.ArticleService;
import com.wechat.publisher.trigger.http.req.SaveArticleRequest;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * 文章库服务实现。
 */
@Service
public class ArticleServiceImpl implements ArticleService {

    private final ArticleRepository repository;

    public ArticleServiceImpl(ArticleRepository repository) {
        this.repository = repository;
    }

    @Override
    public Article save(SaveArticleRequest request) {
        if (request.title() == null || request.title().isBlank()) {
            throw new IllegalArgumentException("文章标题不能为空");
        }
        if (request.markdown() == null || request.markdown().isBlank()) {
            throw new IllegalArgumentException("文章正文不能为空");
        }
        Article existing = request.id() == null || request.id().isBlank()
                ? null
                : repository.findById(request.id()).orElse(null);
        Instant now = Instant.now();
        Article article = new Article(
                existing == null ? IdGenerator.next("art") : existing.id(),
                UserIds.normalize(request.userId()),
                request.title(),
                nullToEmpty(request.digest()),
                request.markdown(),
                nullToEmpty(request.cover()),
                request.status() == null || request.status().isBlank() ? "DRAFT" : request.status(),
                nullToEmpty(request.author()),
                nullToEmpty(request.templateId()),
                nullToEmpty(request.accountId()),
                nullToEmpty(request.sourceUrl()),
                nullToEmpty(request.styleTemplateId()),
                existing == null ? now : existing.createdAt(),
                now,
                existing == null ? null : existing.publishedAt()
        );
        return repository.save(article);
    }

    @Override
    public List<Article> list(String keyword) {
        return repository.findAll(keyword);
    }

    @Override
    public List<Article> list(Long userId, String keyword) {
        return repository.findByUserId(normalizeUserId(userId), keyword);
    }

    @Override
    public Article requireArticle(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("文章 ID 不能为空");
        }
        return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("文章不存在：" + id));
    }

    @Override
    public void delete(String id) {
        requireArticle(id);
        repository.deleteById(id);
    }

    @Override
    public Article markPublished(Article article) {
        Instant now = Instant.now();
        Article updated = new Article(
                article.id(),
                article.userId(),
                article.title(),
                article.digest(),
                article.markdown(),
                article.cover(),
                "PUBLISHED",
                article.author(),
                article.templateId(),
                article.accountId(),
                article.sourceUrl(),
                article.styleTemplateId(),
                article.createdAt(),
                now,
                now
        );
        return repository.save(updated);
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private Long normalizeUserId(Long userId) {
        return UserIds.normalize(userId);
    }
}
