package com.wechat.publisher.service.impl;

import com.wechat.publisher.common.model.ArticleTemplate;
import com.wechat.publisher.common.model.StyleLearningRecord;
import com.wechat.publisher.common.model.StyleLearningResult;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.JsonUtil;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.ArticleTemplateService;
import com.wechat.publisher.service.StyleLearningService;
import com.wechat.publisher.trigger.http.req.SaveStyleTemplateRequest;
import com.wechat.publisher.trigger.http.req.SaveTemplateRequest;
import com.wechat.publisher.trigger.http.req.SyncStyleLearningRequest;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * 公众号链接样式复制服务。真实抓取失败时返回可继续编辑的兜底内容。
 */
@Service
public class StyleLearningServiceImpl implements StyleLearningService {

    private static final Pattern TITLE_PATTERN = Pattern.compile("<title>(.*?)</title>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern IMAGE_ATTR_PATTERN = Pattern.compile("<img[^>]+(?:src|data-src|data-original|data-backsrc|srcset)=[\"']([^\"']+)[\"']", Pattern.CASE_INSENSITIVE);
    private static final Pattern IMAGE_URL_ATTR_PATTERN = Pattern.compile("\\b(?:src|data-src|data-original|data-backsrc|srcset)=[\"']([^\"']+)[\"']", Pattern.CASE_INSENSITIVE);
    private static final Pattern CSS_URL_PATTERN = Pattern.compile("url\\([\"']?([^\"')]+)[\"']?\\)", Pattern.CASE_INSENSITIVE);
    private static final Pattern STYLE_ATTR_PATTERN = Pattern.compile("style=[\"']([^\"']+)[\"']", Pattern.CASE_INSENSITIVE);
    private static final Pattern ARTICLE_BODY_PATTERN = Pattern.compile("(?is)<article[^>]*id=[\"']js_content[\"'][^>]*>(.*)</article>");
    private static final String EXPORTER_FAILURE_PREFIX = "公众号导出器不可用，已改用基础抓取：";
    private static final String USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

    private final ArticleTemplateService templateService;
    private final JdbcTemplate jdbcTemplate;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final SecureRandom secureRandom = new SecureRandom();

    public StyleLearningServiceImpl(ArticleTemplateService templateService, JdbcTemplate jdbcTemplate) {
        this.templateService = templateService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public StyleLearningResult parseUrl(String url) {
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("公众号链接不能为空");
        }
        String targetUrl = url.trim();
        List<String> warnings = new ArrayList<>();
        StyleLearningResult exported = parseWithNodeExporter(targetUrl, warnings);
        if (exported != null) {
            return exported;
        }

        String html = downloadWechatHtml(targetUrl, warnings);
        if (hasWechatArticleContent(html)) {
            return buildResultFromHtml(targetUrl, html, warnings);
        }

        if (!html.isBlank()) {
            warnings.add("直接下载未识别到公众号正文，已尝试使用浏览器兜底解析。");
        }
        return buildResultFromHtml(targetUrl, "", warnings);
    }

    private String downloadWechatHtml(String targetUrl, List<String> warnings) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(targetUrl))
                    .timeout(Duration.ofSeconds(8))
                    .header("User-Agent", USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                    .header("Accept-Language", "zh-CN,zh;q=0.9,en;q=0.8")
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                warnings.add("链接返回异常状态码 " + response.statusCode() + "，已尝试使用浏览器兜底解析。");
                return "";
            }
            String html = response.body() == null ? "" : response.body();
            if (isWechatErrorPage(html)) {
                warnings.add("微信返回了错误或验证页面，已尝试使用浏览器兜底解析。");
                return "";
            }
            return html;
        } catch (Exception ex) {
            warnings.add("链接直接下载失败，已尝试使用浏览器兜底解析：" + ex.getMessage());
            return "";
        }
    }

    private boolean hasWechatArticleContent(String html) {
        String value = html == null ? "" : html;
        return value.contains("id=\"js_content\"") || value.contains("id='js_content'");
    }

    private StyleLearningResult buildResultFromHtml(String targetUrl, String html, List<String> warnings) {
        String title = extractTitle(html);
        if (title.isBlank()) {
            title = "公众号样式复制稿";
            warnings.add("未能识别文章标题，可在编辑区手动调整。");
        }
        List<String> assets = extractAssets(html);
        String markdown = html.isBlank() ? fallbackMarkdown(title, targetUrl) : htmlToMarkdown(title, html);
        Map<String, Object> styleProfile = detectStyleProfile(html, assets);
        styleProfile.put("source", html.isBlank() ? "fallback" : "direct-download");
        return new StyleLearningResult(title, markdown, html, styleProfile, assets, warnings);
    }

    /**
     * 优先使用前端脚本中的 Playwright 导出器解析公众号正文。
     *
     * @param url 待解析的公众号文章链接
     * @param warnings 导出失败时写入用户可见的降级原因
     * @return 成功时返回完整解析结果；导出器不可用或失败时返回 null，让调用方进入基础抓取兜底
     */
    private StyleLearningResult parseWithNodeExporter(String url, List<String> warnings) {
        Path frontendDir = resolveFrontendDir();
        Path exporter = frontendDir.resolve("scripts/export-wechat-article.mjs");
        if (!Files.exists(exporter)) {
            warnings.add(EXPORTER_FAILURE_PREFIX + "未找到导出脚本 " + exporter);
            return null;
        }
        try {
            Process process = new ProcessBuilder(
                    "npm", "run", "export:wechat", "--", url, "--timeout", "30000", "--no-images"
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
            String outputDir = String.valueOf(payload.getOrDefault("outputDir", ""));
            markdown = stripYamlFrontMatter(markdown);
            String title = String.valueOf(payload.getOrDefault("title", "公众号样式复制稿"));
            List<String> exporterWarnings = toStringList(payload.get("warnings"));
            List<String> assets = toStringList(payload.get("assets"));
            String cover = String.valueOf(payload.getOrDefault("cover", ""));
            if (!cover.isBlank() && !assets.contains(cover)) {
                assets = new ArrayList<>(assets);
                assets.add(0, cover);
            }
            Map<String, Object> styleProfile = new LinkedHashMap<>();
            styleProfile.putAll(detectStyleProfile(html, assets));
            styleProfile.put("source", "playwright-exporter");
            styleProfile.put("cover", cover);
            styleProfile.put("htmlPath", htmlPath);
            styleProfile.put("articlePath", articlePath);
            styleProfile.put("outputDir", outputDir);
            styleProfile.put("rawHtml", extractArticleInnerHtml(html));
            return new StyleLearningResult(title, markdown, html, styleProfile, assets, exporterWarnings);
        } catch (IllegalArgumentException exception) {
            warnings.add(EXPORTER_FAILURE_PREFIX + exception.getMessage());
            return null;
        } catch (Exception exception) {
            warnings.add(EXPORTER_FAILURE_PREFIX + exception.getMessage());
            return null;
        }
    }

    private String stripYamlFrontMatter(String markdown) {
        if (markdown == null || !markdown.startsWith("---")) {
            return markdown == null ? "" : markdown;
        }
        int end = markdown.indexOf("\n---", 3);
        if (end < 0) {
            return markdown;
        }
        int bodyStart = end + "\n---".length();
        if (markdown.startsWith("\r\n", bodyStart)) {
            bodyStart += 2;
        } else if (markdown.startsWith("\n", bodyStart)) {
            bodyStart += 1;
        }
        return markdown.substring(bodyStart).trim();
    }

    private String localizeExportHtmlAssets(String html, String outputDir) {
        if (html == null || html.isBlank() || outputDir == null || outputDir.isBlank()) {
            return html == null ? "" : html;
        }
        return html.replaceAll("(?i)(src=[\"'])assets/", "$1" + exportPublicBase(outputDir) + "/assets/");
    }

    private List<String> localizeExportAssetUrls(List<String> assets, String outputDir) {
        if (assets == null || assets.isEmpty() || outputDir == null || outputDir.isBlank()) {
            return assets == null ? List.of() : assets;
        }
        String publicBase = exportPublicBase(outputDir);
        return assets.stream()
                .map(asset -> asset.startsWith("assets/") ? publicBase + "/" + asset : asset)
                .toList();
    }

    private String exportPublicBase(String outputDir) {
        Path exportsRoot = resolveFrontendDir().resolve("exports").toAbsolutePath().normalize();
        Path exportPath = Paths.get(outputDir).toAbsolutePath().normalize();
        if (!exportPath.startsWith(exportsRoot)) {
            return "";
        }
        return "/wechat-exports/" + exportsRoot.relativize(exportPath).toString().replace('\\', '/');
    }

    private String extractArticleInnerHtml(String html) {
        Matcher matcher = ARTICLE_BODY_PATTERN.matcher(html == null ? "" : html);
        return matcher.find() ? matcher.group(1).trim() : (html == null ? "" : html);
    }

    /**
     * 兼容从项目根目录或 wechat-publisher-backend 模块目录启动后端的两种常见方式。
     *
     * @return wechat-theme-editor前端目录；若候选目录都不存在，返回默认相对目录用于后续错误提示
     */
    private Path resolveFrontendDir() {
        List<Path> candidates = List.of(
                Path.of("wechat-theme-editor").toAbsolutePath().normalize(),
                Path.of("..", "wechat-theme-editor").toAbsolutePath().normalize()
        );
        return candidates.stream()
                .filter(Files::isDirectory)
                .findFirst()
                .orElse(candidates.get(1));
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
        return templateService.save(new SaveTemplateRequest(null, String.valueOf(UserIds.DEFAULT_USER_ID), request.name(), "", theme, settings, false));
    }

    @Override
    public StyleLearningRecord syncFromPlugin(String apiKey, SyncStyleLearningRequest request) {
        Long userId = resolveUserIdByApiKey(apiKey);
        if (request.title() == null || request.title().isBlank()) {
            throw new IllegalArgumentException("文章标题不能为空");
        }
        String html = request.html() == null ? "" : request.html();
        String markdown = request.markdown() == null ? "" : request.markdown();
        if (html.isBlank() && markdown.isBlank()) {
            throw new IllegalArgumentException("学习内容不能为空");
        }
        Map<String, Object> styleProfile = new LinkedHashMap<>();
        if (request.styleProfile() != null) {
            styleProfile.putAll(request.styleProfile());
        }
        List<String> assets = mergeAssets(request.assets(), html, styleProfile);
        if (!styleProfile.containsKey("primary")) {
            styleProfile.putAll(detectStyleProfile(html, assets));
        }
        styleProfile.putIfAbsent("source", "browser-plugin");
        styleProfile.put("imageHandling", "remote-url");

        StyleLearningRecord record = new StyleLearningRecord(
                IdGenerator.next("slr"),
                userId,
                request.title().trim(),
                request.sourceUrl() == null ? "" : request.sourceUrl(),
                markdown,
                html,
                styleProfile,
                assets,
                Instant.now()
        );
        jdbcTemplate.update("""
                INSERT INTO style_learning_record
                  (id, user_id, title, source_url, markdown, html, style_profile_json, assets_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, record.id(), record.userId(), record.title(), record.sourceUrl(), record.markdown(), record.html(),
                JsonUtil.toJson(record.styleProfile()), JsonUtil.toJson(Map.of("items", record.assets())),
                Timestamp.from(record.createdAt()));
        jdbcTemplate.update("UPDATE style_learning_api_key SET last_used_at = CURRENT_TIMESTAMP WHERE api_key = ?", apiKey.trim());
        return record;
    }

    @Override
    public List<StyleLearningRecord> listRecords(Long userId) {
        Long owner = UserIds.normalize(userId);
        return jdbcTemplate.query("""
                SELECT * FROM style_learning_record
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT 80
                """, (rs, rowNum) -> new StyleLearningRecord(
                rs.getString("id"),
                rs.getLong("user_id"),
                rs.getString("title"),
                rs.getString("source_url"),
                rs.getString("markdown"),
                rs.getString("html"),
                JsonUtil.toMap(rs.getString("style_profile_json")),
                toAssetList(JsonUtil.toMap(rs.getString("assets_json")).get("items")),
                rs.getTimestamp("created_at").toInstant()
        ), owner);
    }

    @Override
    public void deleteRecord(Long userId, String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("样式复制记录 ID 不能为空");
        }
        Long owner = UserIds.normalize(userId);
        int deleted = jdbcTemplate.update("DELETE FROM style_learning_record WHERE id = ? AND user_id = ?", id, owner);
        if (deleted == 0) {
            throw new IllegalArgumentException("样式复制记录不存在：" + id);
        }
    }

    @Override
    public String getOrCreateApiKey(Long userId) {
        Long owner = UserIds.normalize(userId);
        List<String> existing = jdbcTemplate.queryForList(
                "SELECT api_key FROM style_learning_api_key WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
                String.class,
                owner
        );
        if (!existing.isEmpty()) {
            return existing.get(0);
        }
        byte[] bytes = new byte[30];
        secureRandom.nextBytes(bytes);
        String apiKey = "slk_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        jdbcTemplate.update("INSERT INTO style_learning_api_key (api_key, user_id, created_at) VALUES (?, ?, ?)",
                apiKey, owner, Timestamp.from(Instant.now()));
        return apiKey;
    }

    private Long resolveUserIdByApiKey(String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalArgumentException("缺少样式复制密钥");
        }
        List<Long> userIds = jdbcTemplate.queryForList(
                "SELECT user_id FROM style_learning_api_key WHERE api_key = ? LIMIT 1",
                Long.class,
                apiKey.trim()
        );
        if (userIds.isEmpty()) {
            throw new IllegalArgumentException("样式复制密钥无效");
        }
        return userIds.get(0);
    }

    private List<String> toAssetList(Object value) {
        if (value instanceof List<?> values) {
            return values.stream().map(String::valueOf).toList();
        }
        return List.of();
    }

    private List<String> mergeAssets(List<String> requestAssets, String html, Map<String, Object> styleProfile) {
        Set<String> merged = new LinkedHashSet<>();
        if (requestAssets != null) {
            requestAssets.stream()
                    .flatMap(asset -> splitImageCandidates(asset).stream())
                    .forEach(merged::add);
        }
        Object cover = styleProfile == null ? null : styleProfile.get("cover");
        if (cover != null) {
            merged.addAll(splitImageCandidates(String.valueOf(cover)));
        }
        extractAssets(html).forEach(merged::add);
        return merged.stream().filter(this::isDownloadableImageUrl).toList();
    }

    private Map<String, String> localizeRemoteAssets(String title, String sourceUrl, List<String> assets) {
        Map<String, String> localized = new LinkedHashMap<>();
        if (assets == null || assets.isEmpty()) {
            return localized;
        }
        String safeTitle = safePathSegment(title);
        Path assetDir = resolveFrontendDir()
                .resolve("exports")
                .resolve("style-learning-assets")
                .resolve(safeTitle)
                .toAbsolutePath()
                .normalize();
        try {
            Files.createDirectories(assetDir);
        } catch (Exception ignored) {
            return localized;
        }
        for (String asset : assets) {
            if (!isDownloadableImageUrl(asset)) {
                continue;
            }
            try {
                HttpRequest request = HttpRequest.newBuilder(URI.create(asset))
                        .timeout(Duration.ofSeconds(12))
                        .header("User-Agent", USER_AGENT)
                        .header("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8")
                        .header("Referer", resolveImageReferer(sourceUrl))
                        .GET()
                        .build();
                HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
                if (response.statusCode() >= 400 || response.body() == null || response.body().length == 0) {
                    continue;
                }
                if (isWechatBlockedPlaceholder(response.body())) {
                    continue;
                }
                String extension = imageExtension(asset, response.headers().firstValue("Content-Type").orElse(""));
                String filename = hash(asset) + extension;
                Path target = assetDir.resolve(filename);
                Files.write(target, response.body(), StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
                String publicUrl = "/wechat-exports/style-learning-assets/" + safeTitle + "/" + filename;
                localized.put(asset, publicUrl);
            } catch (Exception ignored) {
                // Keep the remote URL when an individual image cannot be downloaded.
            }
        }
        return localized;
    }

    private boolean isWechatBlockedPlaceholder(byte[] imageBytes) {
        if (imageBytes == null || imageBytes.length == 0 || imageBytes.length > 20_000) {
            return false;
        }
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(imageBytes));
            if (image == null) {
                return false;
            }
            int width = image.getWidth();
            int height = image.getHeight();
            return width >= 600 && height > 0 && height <= 160 && width / (double) height >= 6.0;
        } catch (Exception ignored) {
            return false;
        }
    }

    private String replaceAssetUrls(String content, Map<String, String> replacements) {
        String result = content == null ? "" : content;
        for (Map.Entry<String, String> entry : replacements.entrySet()) {
            result = result.replace(entry.getKey(), entry.getValue());
        }
        return result;
    }

    @SuppressWarnings("unchecked")
    private void replaceProfileAssetUrls(Object value, Map<String, String> replacements) {
        if (value instanceof Map<?, ?> source) {
            ((Map<Object, Object>) source).replaceAll((key, current) -> replaceProfileValue(current, replacements));
        } else if (value instanceof List<?> source) {
            List<Object> list = (List<Object>) source;
            for (int index = 0; index < list.size(); index += 1) {
                list.set(index, replaceProfileValue(list.get(index), replacements));
            }
        }
    }

    private Object replaceProfileValue(Object value, Map<String, String> replacements) {
        if (value instanceof String text) {
            return replaceAssetUrls(text, replacements);
        }
        replaceProfileAssetUrls(value, replacements);
        return value;
    }

    private String normalizeMarkdownImageLines(String markdown) {
        return Pattern.compile("(?m)^(\\s*)(/wechat-exports/[^\\s)]+)(\\s*)$")
                .matcher(markdown == null ? "" : markdown)
                .replaceAll("$1![]($2)$3");
    }

    private boolean isRemoteImageUrl(String value) {
        String url = value == null ? "" : value.trim();
        return url.startsWith("http://") || url.startsWith("https://");
    }

    private boolean isDownloadableImageUrl(String value) {
        String url = value == null ? "" : value.trim();
        return isRemoteImageUrl(url) && !url.startsWith("data:") && !url.startsWith("blob:");
    }

    private String resolveImageReferer(String sourceUrl) {
        return isRemoteImageUrl(sourceUrl) ? sourceUrl : "https://mp.weixin.qq.com/";
    }

    private String imageExtension(String url, String contentType) {
        String type = contentType == null ? "" : contentType.toLowerCase();
        if (type.contains("png")) return ".png";
        if (type.contains("webp")) return ".webp";
        if (type.contains("gif")) return ".gif";
        if (type.contains("svg")) return ".svg";
        if (type.contains("jpeg") || type.contains("jpg")) return ".jpg";
        String lowerUrl = url == null ? "" : url.toLowerCase();
        if (lowerUrl.contains("wx_fmt=gif") || lowerUrl.contains("tp=gif") || lowerUrl.contains("format=gif")) return ".gif";
        if (lowerUrl.contains("wx_fmt=webp") || lowerUrl.contains("tp=webp") || lowerUrl.contains("format=webp")) return ".webp";
        if (lowerUrl.contains("wx_fmt=png") || lowerUrl.contains("format=png")) return ".png";
        if (lowerUrl.contains("wx_fmt=jpg") || lowerUrl.contains("wx_fmt=jpeg") || lowerUrl.contains("format=jpg") || lowerUrl.contains("format=jpeg")) return ".jpg";
        String path = URI.create(url).getPath().toLowerCase();
        for (String extension : List.of(".png", ".webp", ".gif", ".svg", ".jpg", ".jpeg")) {
            if (path.endsWith(extension)) {
                return ".jpeg".equals(extension) ? ".jpg" : extension;
            }
        }
        return ".jpg";
    }

    private String hash(String value) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest).substring(0, 24);
    }

    private String safePathSegment(String value) {
        String clean = value == null ? "untitled" : value.replaceAll("[\\\\/:*?\"<>|\\s]+", "-").replaceAll("^-+|-+$", "");
        return clean.isBlank() ? "untitled" : clean.substring(0, Math.min(clean.length(), 60));
    }

    private String extractTitle(String html) {
        Matcher matcher = TITLE_PATTERN.matcher(html == null ? "" : html);
        if (!matcher.find()) {
            return "";
        }
        return decode(stripTags(matcher.group(1))).replace("微信公众平台", "").trim();
    }

    private List<String> extractAssets(String html) {
        Set<String> assets = new LinkedHashSet<>();
        String source = html == null ? "" : html;
        Matcher imageMatcher = IMAGE_ATTR_PATTERN.matcher(source);
        while (imageMatcher.find() && assets.size() < 80) {
            assets.addAll(splitImageCandidates(imageMatcher.group(1)));
        }
        Matcher attrMatcher = IMAGE_URL_ATTR_PATTERN.matcher(source);
        while (attrMatcher.find() && assets.size() < 100) {
            assets.addAll(splitImageCandidates(attrMatcher.group(1)));
        }
        Matcher cssMatcher = CSS_URL_PATTERN.matcher(source);
        while (cssMatcher.find() && assets.size() < 120) {
            assets.addAll(splitImageCandidates(cssMatcher.group(1)));
        }
        return assets.stream().filter(this::isDownloadableImageUrl).toList();
    }

    private List<String> splitImageCandidates(String value) {
        String source = value == null ? "" : decode(value).trim();
        if (source.isBlank()) {
            return List.of();
        }
        List<String> candidates = new ArrayList<>();
        for (String candidate : source.split("\\s*,\\s*")) {
            String cleaned = candidate.trim().replaceAll("\\s+\\d+(?:\\.\\d+)?[wx]$", "");
            if (cleaned.startsWith("//")) {
                cleaned = "https:" + cleaned;
            }
            if (isDownloadableImageUrl(cleaned)) {
                candidates.add(cleaned);
            }
        }
        return candidates;
    }

    private Map<String, Object> detectStyleProfile(String html, List<String> assets) {
        Map<String, Object> profile = new LinkedHashMap<>();
        String primary = detectPrimaryColor(html);
        profile.put("primary", primary);
        profile.put("soft", mixSoftColor(primary));
        profile.put("titleStyle", html != null && html.contains("border") ? "border-title" : "clean-title");
        profile.put("imageCount", assets.size());
        profile.put("source", "wechat-url");
        profile.put("article", extractFirstStyle(html, "section|article|div"));
        profile.put("paragraph", extractFirstStyle(html, "p"));
        Map<String, Object> headings = new LinkedHashMap<>();
        headings.put("h1", extractFirstStyle(html, "h1|strong"));
        headings.put("h2", extractFirstStyle(html, "h2"));
        headings.put("h3", extractFirstStyle(html, "h3"));
        profile.put("headings", headings);
        profile.put("quote", extractFirstStyle(html, "blockquote"));
        profile.put("image", extractFirstStyle(html, "img"));
        return profile;
    }

    private String detectPrimaryColor(String html) {
        Matcher matcher = Pattern.compile("#[0-9a-fA-F]{6}").matcher(html == null ? "" : html);
        Map<String, Integer> counts = new LinkedHashMap<>();
        while (matcher.find()) {
            String color = matcher.group().toLowerCase();
            if (!List.of("#ffffff", "#000000", "#f8f8f8", "#f7f7f7").contains(color)) {
                counts.put(color, counts.getOrDefault(color, 0) + 1);
            }
        }
        return counts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("#d96b4a");
    }

    private String mixSoftColor(String primary) {
        return "#fff6f0";
    }

    private Map<String, Object> extractFirstStyle(String html, String tagPattern) {
        Matcher tagMatcher = Pattern.compile("<(?:" + tagPattern + ")[^>]*>", Pattern.CASE_INSENSITIVE).matcher(html == null ? "" : html);
        while (tagMatcher.find()) {
            Matcher styleMatcher = STYLE_ATTR_PATTERN.matcher(tagMatcher.group());
            if (styleMatcher.find()) {
                return parseStyleDeclaration(styleMatcher.group(1));
            }
        }
        return Map.of();
    }

    private Map<String, Object> parseStyleDeclaration(String style) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (String declaration : style.split(";")) {
            String[] parts = declaration.split(":", 2);
            if (parts.length != 2) {
                continue;
            }
            String key = parts[0].trim().toLowerCase();
            String value = parts[1].trim();
            switch (key) {
                case "color" -> values.put("color", value);
                case "background", "background-color" -> values.put("backgroundColor", value);
                case "font-size" -> values.put("fontSize", value);
                case "line-height" -> values.put("lineHeight", value);
                case "text-align" -> values.put("textAlign", value);
                case "border-left" -> values.put("borderLeft", value);
                case "border-radius" -> values.put("borderRadius", value);
                case "padding" -> values.put("padding", value);
                case "margin" -> values.put("margin", value);
                default -> {
                }
            }
        }
        return values;
    }

    /**
     * 微信在风控、链接失效或环境异常时会返回一个普通 HTML 错误页。
     * 这里先识别掉这类页面，避免把“未知错误，请稍后再试”误当作正文回填到编辑器。
     */
    private boolean isWechatErrorPage(String html) {
        String text = decode(stripTags(html == null ? "" : html)).replaceAll("\\s+", "");
        if (text.isBlank()) {
            return false;
        }
        return text.contains("未知错误，请稍后再试")
                || text.contains("环境异常")
                || text.contains("验证")
                || text.contains("请在微信客户端打开链接")
                || text.contains("该内容已被发布者删除")
                || text.contains("内容不存在");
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
