package com.wechat.publisher.service;

import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.trigger.http.req.CreateTopicAnalysisRequest;
import com.wechat.publisher.trigger.http.resp.TopicAnalysisDetailResponse;
import java.util.List;

public interface TopicAnalysisService {

    TopicAnalysis create(CreateTopicAnalysisRequest request);

    List<TopicAnalysis> list(String keyword);

    TopicAnalysisDetailResponse detail(String id);

    TopicAnalysis rerun(String id);

    void delete(String id);
}
