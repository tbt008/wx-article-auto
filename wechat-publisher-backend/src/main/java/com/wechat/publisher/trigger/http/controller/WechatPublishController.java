package com.wechat.publisher.trigger.http.controller;

import com.wechat.publisher.applicationcase.WechatPublishApplicationCase;
import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.common.model.Article;
import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.model.ChangeLog;
import com.wechat.publisher.common.model.PublishRecord;
import com.wechat.publisher.common.model.StyleLearningRecord;
import com.wechat.publisher.common.model.StyleLearningResult;
import com.wechat.publisher.common.model.TopicAnalysis;
import com.wechat.publisher.common.resp.ApiResponse;
import com.wechat.publisher.service.StyleLearningService;
import com.wechat.publisher.service.TopicAnalysisService;
import com.wechat.publisher.trigger.http.req.CreateTopicAnalysisRequest;
import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.ParseStyleUrlRequest;
import com.wechat.publisher.trigger.http.req.PublishArticleRequest;
import com.wechat.publisher.trigger.http.req.PublishDraftRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
import com.wechat.publisher.trigger.http.req.SaveAnnouncementSettingsRequest;
import com.wechat.publisher.trigger.http.req.SaveAccountRequest;
import com.wechat.publisher.trigger.http.req.SaveArticleRequest;
import com.wechat.publisher.trigger.http.req.SaveStyleTemplateRequest;
import com.wechat.publisher.trigger.http.req.SaveTemplateRequest;
import com.wechat.publisher.trigger.http.req.SyncStyleLearningRequest;
import com.wechat.publisher.trigger.http.req.UpdateImageProbeRequest;
import com.wechat.publisher.trigger.http.req.UpdateProfileRequest;
import com.wechat.publisher.trigger.http.resp.AnnouncementSettingsResponse;
import com.wechat.publisher.trigger.http.resp.AccountResponse;
import com.wechat.publisher.trigger.http.resp.CoverMaterialResponse;
import com.wechat.publisher.trigger.http.resp.DashboardResponse;
import com.wechat.publisher.trigger.http.resp.LoginResponse;
import com.wechat.publisher.trigger.http.resp.PublishDraftResponse;
import com.wechat.publisher.trigger.http.resp.StyleLearningKeyResponse;
import com.wechat.publisher.trigger.http.resp.TopicAnalysisDetailResponse;
import com.wechat.publisher.trigger.http.resp.WechatImageMaterialResponse;
import com.wechat.publisher.common.util.UserIds;
import java.time.Duration;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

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

    @PostMapping("/auth/register")
    public ApiResponse<LoginResponse> register(@RequestBody RegisterRequest request) {
        return ApiResponse.ok(applicationCase.register(request));
    }

    @GetMapping("/auth/profile")
    public ApiResponse<LoginResponse> profile(@RequestParam Long userId) {
        return ApiResponse.ok(applicationCase.profile(userId));
    }

    @GetMapping("/auth/session")
    public ApiResponse<LoginResponse> session(@RequestHeader(value = "auth-token", required = false) String token) {
        return ApiResponse.ok(applicationCase.session(token));
    }

    @PostMapping("/auth/profile")
    public ApiResponse<LoginResponse> updateProfile(@RequestParam Long userId, @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(applicationCase.updateProfile(userId, request));
    }

    @PostMapping("/auth/logout")
    public ApiResponse<Void> logout(@RequestParam Long userId) {
        applicationCase.logout(userId);
        return ApiResponse.ok(null);
    }

    @GetMapping("/dashboard")
    public ApiResponse<DashboardResponse> dashboard(@RequestParam(required = false) String userId) {
        return ApiResponse.ok(applicationCase.dashboard(userId));
    }

    @GetMapping("/change-logs")
    public ApiResponse<List<ChangeLog>> changeLogs() {
        return ApiResponse.ok(applicationCase.changeLogs());
    }

    @GetMapping("/announcements")
    public ApiResponse<AnnouncementSettingsResponse> visibleAnnouncements() {
        return ApiResponse.ok(applicationCase.visibleAnnouncements());
    }

    @GetMapping("/announcements/settings")
    public ApiResponse<AnnouncementSettingsResponse> announcementSettings() {
        return ApiResponse.ok(applicationCase.announcementSettings());
    }

    @PostMapping("/announcements/settings")
    public ApiResponse<AnnouncementSettingsResponse> saveAnnouncementSettings(@RequestBody SaveAnnouncementSettingsRequest request) {
        return ApiResponse.ok(applicationCase.saveAnnouncementSettings(request));
    }

    @PostMapping("/articles")
    public ApiResponse<Article> saveArticle(@RequestBody SaveArticleRequest request) {
        return ApiResponse.ok(applicationCase.saveArticle(request));
    }

    @GetMapping("/articles")
    public ApiResponse<List<Article>> listArticles(@RequestParam(required = false) String userId, @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(applicationCase.listArticles(userId, keyword));
    }

    @GetMapping("/articles/{id}")
    public ApiResponse<Article> getArticle(@PathVariable String id) {
        return ApiResponse.ok(applicationCase.getArticle(id));
    }

    @DeleteMapping("/articles/{id}")
    public ApiResponse<Void> deleteArticle(@PathVariable String id) {
        applicationCase.deleteArticle(id);
        return ApiResponse.ok(null);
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
    public ApiResponse<List<AccountResponse>> listAccounts(@RequestParam(required = false) String userId) {
        return ApiResponse.ok(applicationCase.listAccounts(userId).stream().map(AccountResponse::from).toList());
    }

    @DeleteMapping("/accounts/{id}")
    public ApiResponse<Void> deleteAccount(@PathVariable String id) {
        applicationCase.deleteAccount(id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/accounts/{id}/cover-material")
    public ApiResponse<CoverMaterialResponse> uploadAccountCoverMaterial(
            @PathVariable String id,
            @RequestParam(required = false) String userId,
            @RequestParam("file") MultipartFile file
    ) {
        return ApiResponse.ok(applicationCase.uploadDefaultCover(userId, id, file));
    }

    @PostMapping("/accounts/{id}/wechat-images")
    public ApiResponse<WechatImageMaterialResponse> uploadWechatImage(
            @PathVariable String id,
            @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "content") String usageType,
            @RequestParam("file") MultipartFile file
    ) {
        return ApiResponse.ok(WechatImageMaterialResponse.from(applicationCase.uploadWechatImage(userId, id, usageType, file)));
    }

    @GetMapping("/accounts/{id}/wechat-images")
    public ApiResponse<List<WechatImageMaterialResponse>> listWechatImages(
            @PathVariable String id,
            @RequestParam(required = false) String userId
    ) {
        return ApiResponse.ok(applicationCase.listWechatImages(userId, id).stream().map(WechatImageMaterialResponse::from).toList());
    }

    @PostMapping("/wechat-images/{id}/probe")
    public ApiResponse<WechatImageMaterialResponse> updateWechatImageProbe(
            @PathVariable String id,
            @RequestBody UpdateImageProbeRequest request
    ) {
        return ApiResponse.ok(WechatImageMaterialResponse.from(applicationCase.updateWechatImageProbe(id, request.displayStatus(), request.probeMessage())));
    }

    @DeleteMapping("/wechat-images/{id}")
    public ApiResponse<Void> deleteWechatImage(@PathVariable String id) {
        applicationCase.deleteWechatImage(id);
        return ApiResponse.ok(null);
    }

    @GetMapping("/wechat-images/{id}/preview")
    public ResponseEntity<byte[]> previewWechatImage(@PathVariable String id) {
        WechatDraftPort.MaterialContent content = applicationCase.previewWechatImage(id);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePrivate())
                .contentType(MediaType.parseMediaType(content.contentType()))
                .body(content.bytes());
    }

    @PostMapping("/templates")
    public ApiResponse<ArticleTemplate> saveTemplate(@RequestBody SaveTemplateRequest request) {
        return ApiResponse.ok(applicationCase.saveTemplate(request));
    }

    @GetMapping("/templates")
    public ApiResponse<List<ArticleTemplate>> listTemplates(@RequestParam(required = false) String userId) {
        return ApiResponse.ok(applicationCase.listTemplates(userId));
    }

    @DeleteMapping("/templates/{id}")
    public ApiResponse<Void> deleteTemplate(@PathVariable String id) {
        applicationCase.deleteTemplate(id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/drafts/publish")
    public ApiResponse<PublishDraftResponse> publishDraft(@RequestBody PublishDraftRequest request) {
        return ApiResponse.ok(applicationCase.publishDraft(request));
    }

    @GetMapping("/drafts/records")
    public ApiResponse<List<PublishRecord>> recentRecords(@RequestParam(required = false) String userId) {
        return ApiResponse.ok(applicationCase.recentRecords(userId));
    }

    @DeleteMapping("/drafts/records/{id}")
    public ApiResponse<Void> deletePublishRecord(@PathVariable String id) {
        applicationCase.deletePublishRecord(id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/style-learning/parse-url")
    public ApiResponse<StyleLearningResult> parseStyleUrl(@RequestBody ParseStyleUrlRequest request) {
        return ApiResponse.ok(styleLearningService.parseUrl(request.url()));
    }

    @PostMapping("/style-learning/templates")
    public ApiResponse<ArticleTemplate> saveStyleTemplate(@RequestBody SaveStyleTemplateRequest request) {
        return ApiResponse.ok(styleLearningService.saveTemplate(request));
    }

    @GetMapping("/style-learning/records")
    public ApiResponse<List<StyleLearningRecord>> listStyleLearningRecords(@RequestParam(required = false) String userId) {
        return ApiResponse.ok(styleLearningService.listRecords(UserIds.normalize(userId)));
    }

    @DeleteMapping("/style-learning/records/{id}")
    public ApiResponse<Void> deleteStyleLearningRecord(@PathVariable String id, @RequestParam(required = false) String userId) {
        styleLearningService.deleteRecord(UserIds.normalize(userId), id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/style-learning/plugin-sync")
    public ApiResponse<StyleLearningRecord> syncStyleLearningFromPlugin(
            @RequestHeader(value = "X-Style-Learning-Key", required = false) String apiKey,
            @RequestBody SyncStyleLearningRequest request
    ) {
        return ApiResponse.ok(styleLearningService.syncFromPlugin(apiKey, request));
    }

    @GetMapping("/style-learning/api-key")
    public ApiResponse<StyleLearningKeyResponse> styleLearningApiKey(@RequestParam(required = false) String userId) {
        Long owner = UserIds.normalize(userId);
        return ApiResponse.ok(new StyleLearningKeyResponse(owner, styleLearningService.getOrCreateApiKey(owner)));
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
    public ApiResponse<List<Article>> agentListArticles(@RequestParam(required = false) String userId, @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(applicationCase.listArticles(userId, keyword));
    }

    @PostMapping("/agent/articles/{id}/publish")
    public ApiResponse<PublishDraftResponse> agentPublishArticle(@PathVariable String id, @RequestBody PublishArticleRequest request) {
        return ApiResponse.ok(applicationCase.publishArticle(id, request));
    }
}
