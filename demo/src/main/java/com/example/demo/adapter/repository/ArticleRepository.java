package com.example.demo.adapter.repository;

import com.example.demo.common.model.Article;
import java.util.List;
import java.util.Optional;

/**
 * 文章仓储端口，支撑网页文章库和 Agent 查询文章。
 */
public interface ArticleRepository {

    Article save(Article article);

    Optional<Article> findById(String id);

    List<Article> findAll(String keyword);

    long countAll();

    long countByStatus(String status);
}
