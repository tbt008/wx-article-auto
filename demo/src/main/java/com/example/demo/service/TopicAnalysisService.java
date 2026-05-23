package com.example.demo.service;

import com.example.demo.common.model.TopicAnalysis;
import com.example.demo.trigger.http.req.CreateTopicAnalysisRequest;
import com.example.demo.trigger.http.resp.TopicAnalysisDetailResponse;
import java.util.List;

public interface TopicAnalysisService {

    TopicAnalysis create(CreateTopicAnalysisRequest request);

    List<TopicAnalysis> list(String keyword);

    TopicAnalysisDetailResponse detail(String id);

    TopicAnalysis rerun(String id);

    void delete(String id);
}
