package com.example.demo.trigger.http.controller;

import com.example.demo.applicationcase.WechatPublishApplicationCase;
import com.example.demo.common.model.Article;
import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.model.ChangeLog;
import com.example.demo.common.model.PublishRecord;
import com.example.demo.common.model.StyleLearningResult;
import com.example.demo.common.model.TopicAnalysis;
import com.example.demo.common.resp.ApiResponse;
import com.example.demo.service.StyleLearningService;
import com.example.demo.service.TopicAnalysisService;
import com.example.demo.trigger.http.req.CreateTopicAnalysisRequest;
import com.example.demo.trigger.http.req.LoginRequest;
import com.example.demo.trigger.http.req.ParseStyleUrlRequest;
import com.example.demo.trigger.http.req.PublishArticleRequest;
import com.example.demo.trigger.http.req.PublishDraftRequest;
import com.example.demo.trigger.http.req.SaveAccountRequest;
import com.example.demo.trigger.http.req.SaveArticleRequest;
import com.example.demo.trigger.http.req.SaveStyleTemplateRequest;
import com.example.demo.trigger.http.req.SaveTemplateRequest;
import com.example.demo.trigger.http.resp.AccountResponse;
import com.example.demo.trigger.http.resp.DashboardResponse;
import com.example.demo.trigger.http.resp.LoginResponse;
import com.example.demo.trigger.http.resp.PublishDraftResponse;
import com.example.demo.trigger.http.resp.TopicAnalysisDetailResponse;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 公众号发布 HTTP 入口，只负责协议转换和调用用例编排层。
 */
@RestController
@RequestMapping("/api")
public class WechatPublishController {

    private final WechatPublishApplicationCase applicationCase;
    private final StyleLearningService styleLearningService;
    private final TopicAnalysisService topicAnalysisService;

    public WechatPublishController(
            WechatPublishApplicationCase applicationCase,
            StyleLearningService styleLearningService,
            TopicAnalysisService topicAnalysisService
    ) {
        this.applicationCase = applicationCase;
        this.styleLearningService = styleLearningService;
        this.topicAnalysisService = topicAnalysisService;
    }

    @PostMapping("/auth/login")
    public ApiResponse<LoginResponse> login(@RequestBody LoginRequest request) {
        return ApiResponse.ok(applicationCase.login(request));
    }

    @GetMapping("/dashboard")
    public ApiResponse<DashboardResponse> dashboard() {
        return ApiResponse.ok(applicationCase.dashboard());
    }

    @GetMapping("/change-logs")
    public ApiResponse<List<ChangeLog>> changeLogs() {
        return ApiResponse.ok(applicationCase.changeLogs());
    }

    @PostMapping("/articles")
    public ApiResponse<Article> saveArticle(@RequestBody SaveArticleRequest request) {
        return ApiResponse.ok(applicationCase.saveArticle(request));
    }

    @GetMapping("/articles")
    public ApiResponse<List<Article>> listArticles(@RequestParam(required = false) String keyword) {
        return ApiResponse.ok(applicationCase.listArticles(keyword));
    }

    @GetMapping("/articles/{id}")
    public ApiResponse<Article> getArticle(@PathVariable String id) {
        return ApiResponse.ok(applicationCase.getArticle(id));
    }

    @PostMapping("/articles/{id}/publish")
    public ApiResponse<PublishDraftResponse> publishArticle(@PathVariable String id, @RequestBody PublishArticleRequest request) {
        return ApiResponse.ok(applicationCase.publishArticle(id, request));
    }

    @PostMapping("/accounts")
    public ApiResponse<AccountResponse> saveAccount(@RequestBody SaveAccountRequest request) {
        return ApiResponse.ok(AccountResponse.from(applicationCase.saveAccount(request)));
    }

    @GetMapping("/accounts")
    public ApiResponse<List<AccountResponse>> listAccounts() {
        return ApiResponse.ok(applicationCase.listAccounts().stream().map(AccountResponse::from).toList());
    }

    @PostMapping("/templates")
    public ApiResponse<ArticleTemplate> saveTemplate(@RequestBody SaveTemplateRequest request) {
        return ApiResponse.ok(applicationCase.saveTemplate(request));
    }

    @GetMapping("/templates")
    public ApiResponse<List<ArticleTemplate>> listTemplates() {
        return ApiResponse.ok(applicationCase.listTemplates());
    }

    @PostMapping("/drafts/publish")
    public ApiResponse<PublishDraftResponse> publishDraft(@RequestBody PublishDraftRequest request) {
        return ApiResponse.ok(applicationCase.publishDraft(request));
    }

    @GetMapping("/drafts/records")
    public ApiResponse<List<PublishRecord>> recentRecords() {
        return ApiResponse.ok(applicationCase.recentRecords());
    }

    @PostMapping("/style-learning/parse-url")
    public ApiResponse<StyleLearningResult> parseStyleUrl(@RequestBody ParseStyleUrlRequest request) {
        return ApiResponse.ok(styleLearningService.parseUrl(request.url()));
    }

    @PostMapping("/style-learning/templates")
    public ApiResponse<ArticleTemplate> saveStyleTemplate(@RequestBody SaveStyleTemplateRequest request) {
        return ApiResponse.ok(styleLearningService.saveTemplate(request));
    }

    @PostMapping("/topic-analyses")
    public ApiResponse<TopicAnalysis> createTopicAnalysis(@RequestBody CreateTopicAnalysisRequest request) {
        return ApiResponse.ok(topicAnalysisService.create(request));
    }

    @GetMapping("/topic-analyses")
    public ApiResponse<List<TopicAnalysis>> listTopicAnalyses(@RequestParam(required = false) String keyword) {
        return ApiResponse.ok(topicAnalysisService.list(keyword));
    }

    @GetMapping("/topic-analyses/{id}")
    public ApiResponse<TopicAnalysisDetailResponse> topicAnalysisDetail(@PathVariable String id) {
        return ApiResponse.ok(topicAnalysisService.detail(id));
    }

    @PostMapping("/topic-analyses/{id}/rerun")
    public ApiResponse<TopicAnalysis> rerunTopicAnalysis(@PathVariable String id) {
        return ApiResponse.ok(topicAnalysisService.rerun(id));
    }

    @DeleteMapping("/topic-analyses/{id}")
    public ApiResponse<Void> deleteTopicAnalysis(@PathVariable String id) {
        topicAnalysisService.delete(id);
        return ApiResponse.ok(null);
    }

    @GetMapping("/agent/articles")
    public ApiResponse<List<Article>> agentListArticles(@RequestParam(required = false) String keyword) {
        return ApiResponse.ok(applicationCase.listArticles(keyword));
    }

    @PostMapping("/agent/articles/{id}/publish")
    public ApiResponse<PublishDraftResponse> agentPublishArticle(@PathVariable String id, @RequestBody PublishArticleRequest request) {
        return ApiResponse.ok(applicationCase.publishArticle(id, request));
    }
}
