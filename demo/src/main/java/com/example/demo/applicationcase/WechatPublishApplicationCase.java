package com.example.demo.applicationcase;

import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.model.Article;
import com.example.demo.common.model.PublishRecord;
import com.example.demo.common.model.WechatAccount;
import com.example.demo.common.model.ChangeLog;
import com.example.demo.service.ArticleService;
import com.example.demo.service.ArticleTemplateService;
import com.example.demo.service.AuthService;
import com.example.demo.service.DashboardService;
import com.example.demo.service.PublishService;
import com.example.demo.service.WechatAccountService;
import com.example.demo.trigger.http.req.LoginRequest;
import com.example.demo.trigger.http.req.PublishArticleRequest;
import com.example.demo.trigger.http.req.PublishDraftRequest;
import com.example.demo.trigger.http.req.SaveArticleRequest;
import com.example.demo.trigger.http.req.SaveAccountRequest;
import com.example.demo.trigger.http.req.SaveTemplateRequest;
import com.example.demo.trigger.http.resp.DashboardResponse;
import com.example.demo.trigger.http.resp.LoginResponse;
import com.example.demo.trigger.http.resp.PublishDraftResponse;
import java.util.List;
import org.springframework.stereotype.Component;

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

    public WechatPublishApplicationCase(
            WechatAccountService accountService,
            ArticleTemplateService templateService,
            PublishService publishService,
            ArticleService articleService,
            AuthService authService,
            DashboardService dashboardService
    ) {
        this.accountService = accountService;
        this.templateService = templateService;
        this.publishService = publishService;
        this.articleService = articleService;
        this.authService = authService;
        this.dashboardService = dashboardService;
    }

    public LoginResponse login(LoginRequest request) {
        return authService.login(request);
    }

    public DashboardResponse dashboard() {
        return dashboardService.dashboard();
    }

    public List<ChangeLog> changeLogs() {
        return dashboardService.changeLogs();
    }

    public Article saveArticle(SaveArticleRequest request) {
        return articleService.save(request);
    }

    public List<Article> listArticles(String keyword) {
        return articleService.list(keyword);
    }

    public Article getArticle(String id) {
        return articleService.requireArticle(id);
    }

    public WechatAccount saveAccount(SaveAccountRequest request) {
        return accountService.save(request);
    }

    public List<WechatAccount> listAccounts() {
        return accountService.list();
    }

    public ArticleTemplate saveTemplate(SaveTemplateRequest request) {
        return templateService.save(request);
    }

    public List<ArticleTemplate> listTemplates() {
        return templateService.list();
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
}
