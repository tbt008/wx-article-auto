package com.example.demo.service;

import com.example.demo.common.model.Article;
import com.example.demo.trigger.http.req.SaveArticleRequest;
import java.util.List;

/**
 * 文章库服务，给网站后台和 Agent 共享文章管理能力。
 */
public interface ArticleService {

    Article save(SaveArticleRequest request);

    List<Article> list(String keyword);

    Article requireArticle(String id);

    Article markPublished(Article article);
}
