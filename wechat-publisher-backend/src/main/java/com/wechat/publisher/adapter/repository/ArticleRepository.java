package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.Article;
import java.util.List;
import java.util.Optional;

/**
 * 文章仓储端口，支撑网页文章库和 Agent 查询文章。
 */
public interface ArticleRepository {

    Article save(Article article);

    Optional<Article> findById(String id);

    List<Article> findAll(String keyword);

    List<Article> findByUserId(Long userId, String keyword);

    void deleteById(String id);

    long countAll();

    long countByUserId(Long userId);

    long countByStatus(String status);

    long countByUserIdAndStatus(Long userId, String status);
}
