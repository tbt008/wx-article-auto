package com.wechat.publisher.applicationcase;

import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.model.Article;
import com.wechat.publisher.common.model.PublishRecord;
import com.wechat.publisher.common.model.WechatAccount;
import com.wechat.publisher.common.model.WechatImageMaterial;
import com.wechat.publisher.common.model.ChangeLog;
import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.service.ArticleService;
import com.wechat.publisher.service.ArticleTemplateService;
import com.wechat.publisher.service.AuthService;
import com.wechat.publisher.service.DashboardService;
import com.wechat.publisher.service.PublishService;
import com.wechat.publisher.service.SystemAnnouncementService;
import com.wechat.publisher.service.WechatAccountService;
import com.wechat.publisher.service.WechatImageMaterialService;
import com.wechat.publisher.trigger.http.req.LoginRequest;
import com.wechat.publisher.trigger.http.req.RegisterRequest;
import com.wechat.publisher.trigger.http.req.UpdateProfileRequest;
import com.wechat.publisher.trigger.http.req.PublishArticleRequest;
import com.wechat.publisher.trigger.http.req.PublishDraftRequest;
import com.wechat.publisher.trigger.http.req.SaveArticleRequest;
import com.wechat.publisher.trigger.http.req.SaveAccountRequest;
import com.wechat.publisher.trigger.http.req.SaveAnnouncementSettingsRequest;
import com.wechat.publisher.trigger.http.req.SaveTemplateRequest;
import com.wechat.publisher.trigger.http.resp.AnnouncementSettingsResponse;
import com.wechat.publisher.trigger.http.resp.DashboardResponse;
import com.wechat.publisher.trigger.http.resp.LoginResponse;
import com.wechat.publisher.trigger.http.resp.CoverMaterialResponse;
import com.wechat.publisher.trigger.http.resp.PublishDraftResponse;
import com.wechat.publisher.common.util.UserIds;
import java.util.List;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/**
 * 公众号发布用例编排层，为 HTTP 入口提供稳定的业务动作集合。
 */
@Component
public class WechatPublishApplicationCase {

    private final WechatAccountService accountService;
    private final ArticleTemplateService templateService;
    private final PublishService publishService;
    private final ArticleService articleService;
    private final AuthService authService;
    private final DashboardService dashboardService;
    private final WechatImageMaterialService imageMaterialService;
    private final SystemAnnouncementService announcementService;

    public WechatPublishApplicationCase(
            WechatAccountService accountService,
            ArticleTemplateService templateService,
            PublishService publishService,
            ArticleService articleService,
            AuthService authService,
            DashboardService dashboardService,
            WechatImageMaterialService imageMaterialService,
            SystemAnnouncementService announcementService
    ) {
        this.accountService = accountService;
        this.templateService = templateService;
        this.publishService = publishService;
        this.articleService = articleService;
        this.authService = authService;
        this.dashboardService = dashboardService;
        this.imageMaterialService = imageMaterialService;
        this.announcementService = announcementService;
    }

    public LoginResponse login(LoginRequest request) {
        return authService.login(request);
    }

    public LoginResponse register(RegisterRequest request) {
        return authService.register(request);
    }

    public LoginResponse profile(Long userId) {
        return authService.profile(userId);
    }

    public LoginResponse session(String token) {
        return authService.session(token);
    }

    public LoginResponse updateProfile(Long userId, UpdateProfileRequest request) {
        return authService.updateProfile(userId, request);
    }

    public void logout(Long userId) {
        authService.logout(userId);
    }

    public DashboardResponse dashboard() {
        return dashboardService.dashboard();
    }

    public DashboardResponse dashboard(String userId) {
        return dashboardService.dashboard(UserIds.normalize(userId));
    }

    public List<ChangeLog> changeLogs() {
        return dashboardService.changeLogs();
    }

    public AnnouncementSettingsResponse visibleAnnouncements() {
        return announcementService.visible();
    }

    public AnnouncementSettingsResponse announcementSettings() {
        return announcementService.settings();
    }

    public AnnouncementSettingsResponse saveAnnouncementSettings(SaveAnnouncementSettingsRequest request) {
        return announcementService.save(request.enabled(), request.announcements());
    }

    public Article saveArticle(SaveArticleRequest request) {
        return articleService.save(request);
    }

    public List<Article> listArticles(String keyword) {
        return articleService.list(keyword);
    }

    public List<Article> listArticles(String userId, String keyword) {
        return articleService.list(UserIds.normalize(userId), keyword);
    }

    public Article getArticle(String id) {
        return articleService.requireArticle(id);
    }

    public void deleteArticle(String id) {
        articleService.delete(id);
    }

    public WechatAccount saveAccount(SaveAccountRequest request) {
        return accountService.save(request);
    }

    public List<WechatAccount> listAccounts() {
        return accountService.list();
    }

    public List<WechatAccount> listAccounts(String userId) {
        return accountService.list(UserIds.normalize(userId));
    }

    public void deleteAccount(String id) {
        accountService.delete(id);
    }

    public CoverMaterialResponse uploadDefaultCover(String userId, String accountId, MultipartFile file) {
        return accountService.uploadDefaultCover(UserIds.normalize(userId), accountId, file);
    }

    public WechatImageMaterial uploadWechatImage(String userId, String accountId, String usageType, MultipartFile file) {
        return imageMaterialService.upload(UserIds.normalize(userId), accountId, usageType, file);
    }

    public List<WechatImageMaterial> listWechatImages(String userId, String accountId) {
        return imageMaterialService.list(UserIds.normalize(userId), accountId);
    }

    public WechatImageMaterial updateWechatImageProbe(String materialId, String displayStatus, String probeMessage) {
        return imageMaterialService.updateProbe(materialId, displayStatus, probeMessage);
    }

    public void deleteWechatImage(String materialId) {
        imageMaterialService.delete(materialId);
    }

    public WechatDraftPort.MaterialContent previewWechatImage(String materialId) {
        return imageMaterialService.preview(materialId);
    }

    public ArticleTemplate saveTemplate(SaveTemplateRequest request) {
        return templateService.save(request);
    }

    public List<ArticleTemplate> listTemplates() {
        return templateService.list();
    }

    public List<ArticleTemplate> listTemplates(String userId) {
        return templateService.list(UserIds.normalize(userId));
    }

    public void deleteTemplate(String id) {
        templateService.delete(id);
    }

    public PublishDraftResponse publishDraft(PublishDraftRequest request) {
        return publishService.publishDraft(request);
    }

    public PublishDraftResponse publishArticle(String articleId, PublishArticleRequest request) {
        return publishService.publishArticle(articleId, request);
    }

    public List<PublishRecord> recentRecords() {
        return publishService.recentRecords();
    }

    public List<PublishRecord> recentRecords(String userId) {
        return publishService.recentRecords(UserIds.normalize(userId));
    }

    public void deletePublishRecord(String id) {
        publishService.deleteRecord(id);
    }
}
