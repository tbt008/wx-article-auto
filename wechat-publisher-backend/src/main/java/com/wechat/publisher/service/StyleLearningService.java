package com.wechat.publisher.service;

import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.model.StyleLearningRecord;
import com.wechat.publisher.common.model.StyleLearningResult;
import com.wechat.publisher.trigger.http.req.SaveStyleTemplateRequest;
import com.wechat.publisher.trigger.http.req.SyncStyleLearningRequest;
import java.util.List;

public interface StyleLearningService {

    StyleLearningResult parseUrl(String url);

    ArticleTemplate saveTemplate(SaveStyleTemplateRequest request);

    StyleLearningRecord syncFromPlugin(String apiKey, SyncStyleLearningRequest request);

    List<StyleLearningRecord> listRecords(Long userId);

    void deleteRecord(Long userId, String id);

    String getOrCreateApiKey(Long userId);
}
