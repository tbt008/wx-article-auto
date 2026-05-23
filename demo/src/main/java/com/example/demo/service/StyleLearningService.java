package com.example.demo.service;

import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.model.StyleLearningResult;
import com.example.demo.trigger.http.req.SaveStyleTemplateRequest;

public interface StyleLearningService {

    StyleLearningResult parseUrl(String url);

    ArticleTemplate saveTemplate(SaveStyleTemplateRequest request);
}
