package com.example.demo.service.impl;

import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.common.model.StyleLearningResult;
import com.example.demo.common.util.JsonUtil;
import com.example.demo.service.ArticleTemplateService;
import com.example.demo.service.StyleLearningService;
import com.example.demo.trigger.http.req.SaveStyleTemplateRequest;
import com.example.demo.trigger.http.req.SaveTemplateRequest;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * 公众号链接样式学习服务。真实抓取失败时返回可继续编辑的兜底内容。
 */
@Service
public class StyleLearningServiceImpl implements StyleLearningService {

    private static final Pattern TITLE_PATTERN = Pattern.compile("<title>(.*?)</title>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern IMAGE_PATTERN = Pattern.compile("<img[^>]+src=[\"']([^\"']+)[\"']", Pattern.CASE_INSENSITIVE);

    private final ArticleTemplateService templateService;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public StyleLearningServiceImpl(ArticleTemplateService templateService) {
        this.templateService = templateService;
    }

    @Override
    public StyleLearningResult parseUrl(String url) {
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("公众号链接不能为空");
        }
        StyleLearningResult exported = parseWithNodeExporter(url.trim());
        if (exported != null) {
            return exported;
        }
        List<String> warnings = new ArrayList<>();
        String html = "";
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url.trim()))
                    .timeout(Duration.ofSeconds(8))
                    .header("User-Agent", "Mozilla/5.0")
                    .GET()
                    .build();
            html = httpClient.send(request, HttpResponse.BodyHandlers.ofString()).body();
        } catch (Exception ex) {
            warnings.add("链接抓取失败，已生成可编辑的兜底稿件：" + ex.getMessage());
        }

        String title = extractTitle(html);
        if (title.isBlank()) {
            title = "公众号样式学习稿";
            warnings.add("未能识别文章标题，可在编辑区手动调整。");
        }
        List<String> assets = extractAssets(html);
        String markdown = html.isBlank() ? fallbackMarkdown(title, url) : htmlToMarkdown(title, html);
        Map<String, Object> styleProfile = detectStyleProfile(html, assets);
        return new StyleLearningResult(title, markdown, html, styleProfile, assets, warnings);
    }

    private StyleLearningResult parseWithNodeExporter(String url) {
        Path frontendDir = Path.of("..", "公众号排版").toAbsolutePath().normalize();
        Path exporter = frontendDir.resolve("scripts/export-wechat-article.mjs");
        if (!Files.exists(exporter)) {
            return null;
        }
        try {
            Process process = new ProcessBuilder(
                    "npm", "run", "export:wechat", "--", url, "--no-images", "--timeout", "30000"
            )
                    .directory(frontendDir.toFile())
                    .redirectErrorStream(true)
                    .start();
            boolean finished = process.waitFor(45, java.util.concurrent.TimeUnit.SECONDS);
            String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            if (!finished) {
                process.destroyForcibly();
                throw new IllegalArgumentException("公众号导出超时，请稍后重试或使用 HTML 文件导出。");
            }
            Map<String, Object> payload = extractJsonPayload(output);
            if (!Boolean.TRUE.equals(payload.get("success"))) {
                throw new IllegalArgumentException(String.valueOf(payload.getOrDefault("message", "公众号导出失败")));
            }
            String articlePath = String.valueOf(payload.get("articlePath"));
            String markdown = Files.readString(Path.of(articlePath), StandardCharsets.UTF_8);
            String htmlPath = String.valueOf(payload.getOrDefault("htmlPath", ""));
            String html = htmlPath.isBlank() ? "" : Files.readString(Path.of(htmlPath), StandardCharsets.UTF_8);
            String title = String.valueOf(payload.getOrDefault("title", "公众号样式学习稿"));
            List<String> warnings = toStringList(payload.get("warnings"));
            List<String> assets = toStringList(payload.get("assets"));
            String cover = String.valueOf(payload.getOrDefault("cover", ""));
            if (!cover.isBlank() && !assets.contains(cover)) {
                assets = new ArrayList<>(assets);
                assets.add(0, cover);
            }
            Map<String, Object> styleProfile = new LinkedHashMap<>();
            styleProfile.put("primary", "#d96b4a");
            styleProfile.put("soft", "#fff6f0");
            styleProfile.put("source", "playwright-exporter");
            styleProfile.put("cover", cover);
            styleProfile.put("htmlPath", htmlPath);
            styleProfile.put("articlePath", articlePath);
            styleProfile.put("outputDir", String.valueOf(payload.getOrDefault("outputDir", "")));
            return new StyleLearningResult(title, markdown, html, styleProfile, assets, warnings);
        } catch (IllegalArgumentException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalArgumentException("公众号导出失败：" + exception.getMessage());
        }
    }

    private Map<String, Object> extractJsonPayload(String output) {
        int start = output.lastIndexOf("{\n  \"success\"");
        if (start < 0) {
            start = output.lastIndexOf("{\"success\"");
        }
        if (start < 0) {
            throw new IllegalArgumentException("公众号导出器没有返回 JSON：" + output);
        }
        return JsonUtil.toMap(output.substring(start).trim());
    }

    @SuppressWarnings("unchecked")
    private List<String> toStringList(Object value) {
        if (value instanceof List<?> values) {
            return values.stream().map(String::valueOf).toList();
        }
        return List.of();
    }

    @Override
    public ArticleTemplate saveTemplate(SaveStyleTemplateRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException("模板名称不能为空");
        }
        Map<String, Object> theme = request.styleProfile() == null ? Map.of() : request.styleProfile();
        Map<String, Object> settings = new LinkedHashMap<>();
        if (request.settings() != null) {
            settings.putAll(request.settings());
        }
        settings.put("sourceUrl", request.sourceUrl() == null ? "" : request.sourceUrl());
        return templateService.save(new SaveTemplateRequest(null, request.name(), theme, settings, false));
    }

    private String extractTitle(String html) {
        Matcher matcher = TITLE_PATTERN.matcher(html == null ? "" : html);
        if (!matcher.find()) {
            return "";
        }
        return decode(stripTags(matcher.group(1))).replace("微信公众平台", "").trim();
    }

    private List<String> extractAssets(String html) {
        List<String> assets = new ArrayList<>();
        Matcher matcher = IMAGE_PATTERN.matcher(html == null ? "" : html);
        while (matcher.find() && assets.size() < 12) {
            assets.add(matcher.group(1));
        }
        return assets;
    }

    private Map<String, Object> detectStyleProfile(String html, List<String> assets) {
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("primary", html != null && html.contains("#d92142") ? "#d92142" : "#d96b4a");
        profile.put("soft", "#fff6f0");
        profile.put("titleStyle", html != null && html.contains("border") ? "border-title" : "clean-title");
        profile.put("imageCount", assets.size());
        profile.put("source", "wechat-url");
        return profile;
    }

    private String htmlToMarkdown(String title, String html) {
        String body = html
                .replaceAll("(?is)<script.*?</script>", "")
                .replaceAll("(?is)<style.*?</style>", "")
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>", "\n\n")
                .replaceAll("(?i)</h[1-6]>", "\n\n");
        String text = decode(stripTags(body)).replaceAll("\\n{3,}", "\n\n").trim();
        if (text.length() > 2200) {
            text = text.substring(0, 2200) + "\n\n...";
        }
        return "# " + title + "\n\n" + (text.isBlank() ? fallbackMarkdown(title, "") : text);
    }

    private String fallbackMarkdown(String title, String url) {
        return "# " + title + "\n\n"
                + "这是一篇从公众号链接创建的编辑稿。当前链接可能存在访问限制，系统已经保留来源，方便继续手动编辑。\n\n"
                + "## 样式方向\n\n"
                + "- 标题使用醒目的强调色\n"
                + "- 正文保持清晰行距\n"
                + "- 引用和列表使用柔和背景承载\n\n"
                + "> 来源链接：" + url;
    }

    private String stripTags(String value) {
        return value == null ? "" : value.replaceAll("<[^>]+>", " ");
    }

    private String decode(String value) {
        return value
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"");
    }
}
