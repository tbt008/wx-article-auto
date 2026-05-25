package com.wechat.publisher.service;

import com.wechat.publisher.common.model.Article;
import com.wechat.publisher.trigger.http.req.SaveArticleRequest;
import java.util.List;

/**
 * 文章库服务，给网站后台和 Agent 共享文章管理能力。
 */
public interface ArticleService {

    Article save(SaveArticleRequest request);

    List<Article> list(String keyword);

    List<Article> list(Long userId, String keyword);

    Article requireArticle(String id);

    void delete(String id);

    Article markPublished(Article article);
}
