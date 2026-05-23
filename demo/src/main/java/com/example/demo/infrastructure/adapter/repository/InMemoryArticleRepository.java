package com.example.demo.infrastructure.adapter.repository;

import com.example.demo.adapter.repository.ArticleRepository;
import com.example.demo.common.model.Article;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Repository;

/**
 * 内存版文章仓储，保证本地没有 MySQL 时核心编辑流程仍可联调。
 */
@Repository
@Primary
public class InMemoryArticleRepository implements ArticleRepository {

    private final ConcurrentHashMap<String, Article> articles = new ConcurrentHashMap<>();

    @Override
    public Article save(Article article) {
        articles.put(article.id(), article);
        return article;
    }

    @Override
    public Optional<Article> findById(String id) {
        return Optional.ofNullable(articles.get(id));
    }

    @Override
    public List<Article> findAll(String keyword) {
        return articles.values().stream()
                .filter(article -> keyword == null || keyword.isBlank()
                        || article.title().contains(keyword)
                        || article.digest().contains(keyword))
                .sorted(Comparator.comparing(Article::updatedAt).reversed())
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }

    @Override
    public long countAll() {
        return articles.size();
    }

    @Override
    public long countByStatus(String status) {
        return articles.values().stream().filter(article -> article.status().equals(status)).count();
    }
}
