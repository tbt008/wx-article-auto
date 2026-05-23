package com.example.demo.service.impl;

import com.example.demo.adapter.port.WechatDraftPort;
import com.example.demo.adapter.repository.PublishRecordRepository;
import com.example.demo.common.model.Article;
import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.model.PublishRecord;
import com.example.demo.common.model.WechatAccount;
import com.example.demo.common.util.IdGenerator;
import com.example.demo.service.ArticleService;
import com.example.demo.service.ArticleTemplateService;
import com.example.demo.service.PublishService;
import com.example.demo.service.WechatAccountService;
import com.example.demo.trigger.http.req.PublishArticleRequest;
import com.example.demo.trigger.http.req.PublishDraftRequest;
import com.example.demo.trigger.http.resp.PublishDraftResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * 发布服务实现，负责校验请求、选择账号与配色主题、调用微信草稿箱端口并记录结果。
 */
@Service
public class PublishServiceImpl implements PublishService {

    private final WechatAccountService accountService;
    private final ArticleTemplateService templateService;
    private final ArticleService articleService;
    private final WechatDraftPort wechatDraftPort;
    private final PublishRecordRepository recordRepository;

    public PublishServiceImpl(
            WechatAccountService accountService,
            ArticleTemplateService templateService,
            ArticleService articleService,
            WechatDraftPort wechatDraftPort,
            PublishRecordRepository recordRepository
    ) {
        this.accountService = accountService;
        this.templateService = templateService;
        this.articleService = articleService;
        this.wechatDraftPort = wechatDraftPort;
        this.recordRepository = recordRepository;
    }

    @Override
    public PublishDraftResponse publishDraft(PublishDraftRequest request) {
        if (request.title() == null || request.title().isBlank()) {
            throw new IllegalArgumentException("文章标题不能为空");
        }
        ArticleTemplate template = templateService.requireTemplate(request.templateId());
        String contentHtml = applyTemplateTheme(resolveContentHtml(request), template);
        WechatAccount account = accountService.requireAccount(request.accountId());
        String thumbMediaId = request.thumbMediaId() == null || request.thumbMediaId().isBlank()
                ? account.defaultThumbMediaId()
                : request.thumbMediaId();

        WechatDraftPort.DraftResult result = wechatDraftPort.addDraft(
                account,
                request.title(),
                request.author() == null || request.author().isBlank() ? account.author() : request.author(),
                request.digest(),
                contentHtml,
                thumbMediaId,
                request.contentSourceUrl()
        );
        PublishRecord record = new PublishRecord(
                IdGenerator.next("pub"),
                "",
                request.title(),
                account.id(),
                template.id(),
                "SUCCESS",
                result.mediaId(),
                result.message(),
                Instant.now()
        );
        recordRepository.save(record);
        return new PublishDraftResponse(record.id(), result.mediaId(), "SUCCESS", result.message(), result.mock());
    }

    @Override
    public List<PublishRecord> recentRecords() {
        return recordRepository.findRecent();
    }

    /**
     * 按文章库文章发布，供后台按钮和 Agent 指令共用。
     *
     * @param articleId 文章 ID
     * @param request 发布参数
     * @return 发布结果
     */
    public PublishDraftResponse publishArticle(String articleId, PublishArticleRequest request) {
        Article article = articleService.requireArticle(articleId);
        String accountId = blankToFallback(request.accountId(), article.accountId());
        String templateId = request.templateId();
        PublishDraftRequest draftRequest = new PublishDraftRequest(article.title(), article.markdown(), null, article.digest(), article.author(), accountId, templateId, request.thumbMediaId(), "");
        PublishDraftResponse response = publishDraft(draftRequest);
        articleService.markPublished(article);
        return response;
    }

    private String resolveContentHtml(PublishDraftRequest request) {
        if (request.contentHtml() != null && !request.contentHtml().isBlank()) {
            return request.contentHtml();
        }
        if (request.markdown() != null && !request.markdown().isBlank()) {
            return renderBasicMarkdown(request.markdown());
        }
        throw new IllegalArgumentException("文章正文不能为空");
    }

    private String renderBasicMarkdown(String markdown) {
        StringBuilder html = new StringBuilder("<section style=\"line-height:1.86;word-break:break-word;\">");
        for (String line : markdown.split("\\R")) {
            if (line.startsWith("# ")) {
                html.append("<h1>").append(escape(line.substring(2))).append("</h1>");
            } else if (line.startsWith("## ")) {
                html.append("<h2>").append(escape(line.substring(3))).append("</h2>");
            } else if (!line.isBlank()) {
                html.append("<p>").append(escape(line)).append("</p>");
            }
        }
        html.append("</section>");
        return html.toString();
    }

    private String applyTemplateTheme(String contentHtml, ArticleTemplate template) {
        Map<String, Object> theme = template.theme();
        String primary = themeValue(theme, "primary", "#246bfe");
        String secondary = themeValue(theme, "secondary", "#10b981");
        String accent = themeValue(theme, "accent", "#f59e0b");
        String text = themeValue(theme, "text", "#1f2937");
        String muted = themeValue(theme, "muted", "#6b7280");
        String background = themeValue(theme, "background", "#f8fafc");
        return """
                <section style="margin:0 auto;padding:24px 18px;background:%s;color:%s;font-size:16px;line-height:1.86;word-break:break-word;">
                  <section style="height:4px;width:72px;background:%s;margin:0 0 20px;border-radius:999px;"></section>
                  <section style="border-left:4px solid %s;padding-left:16px;">
                    <section style="color:%s;">%s</section>
                  </section>
                  <section style="margin-top:22px;height:1px;background:%s;"></section>
                </section>
                """.formatted(background, text, accent, primary, muted, contentHtml, secondary);
    }

    private String themeValue(Map<String, Object> theme, String key, String fallback) {
        Object value = theme == null ? null : theme.get(key);
        if (value instanceof String text && !text.isBlank()) {
            return escapeAttribute(text);
        }
        return fallback;
    }

    private String escape(String value) {
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private String escapeAttribute(String value) {
        return value.replace("&", "&amp;")
                .replace("\"", "&quot;")
                .replace("<", "")
                .replace(">", "");
    }

    private String blankToFallback(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
