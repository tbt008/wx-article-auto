package com.wechat.publisher.service;

import com.wechat.publisher.common.model.PublishRecord;
import com.wechat.publisher.trigger.http.req.PublishArticleRequest;
import com.wechat.publisher.trigger.http.req.PublishDraftRequest;
import com.wechat.publisher.trigger.http.resp.PublishDraftResponse;
import java.util.List;

/**
 * 公众号草稿发布领域服务。
 */
public interface PublishService {

    /**
     * 发布文章到公众号草稿箱。
     *
     * @param request 发布请求
     * @return 发布结果
     */
    PublishDraftResponse publishDraft(PublishDraftRequest request);

    /**
     * 发布文章库中的指定文章。
     *
     * @param articleId 文章 ID
     * @param request 发布配置
     * @return 发布结果
     */
    PublishDraftResponse publishArticle(String articleId, PublishArticleRequest request);

    /**
     * 查询最近发布记录。
     *
     * @return 发布记录列表
     */
    List<PublishRecord> recentRecords();

    List<PublishRecord> recentRecords(Long userId);

    void deleteRecord(String id);
}
