package com.wechat.publisher.infrastructure.adapter.port;

import com.wechat.publisher.adapter.port.TopicSearchPort;
import com.wechat.publisher.common.model.TopicArticle;
import com.wechat.publisher.common.util.IdGenerator;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * 基于搜狗微信公开搜索页的真实文章搜索适配器。
 */
@Component
public class SogouWechatTopicSearchAdapter implements TopicSearchPort {

    private static final String SEARCH_URL = "https://weixin.sogou.com/weixin?type=2&query=%s";
    private static final String USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36";
    private static final Pattern ITEM_PATTERN = Pattern.compile("<li\\s+id=\"sogou_vr_11002601_box_\\d+\"[\\s\\S]*?</li>");
    private static final Pattern TITLE_LINK_PATTERN = Pattern.compile("<h3>\\s*<a[^>]+href=\"([^\"]+)\"[^>]*>([\\s\\S]*?)</a>\\s*</h3>");
    private static final Pattern SUMMARY_PATTERN = Pattern.compile("<p\\s+class=\"txt-info\"[^>]*>([\\s\\S]*?)</p>");
    private static final Pattern ACCOUNT_PATTERN = Pattern.compile("<span\\s+class=\"all-time-y2\"[^>]*>([\\s\\S]*?)</span>");
    private static final Pattern TIME_PATTERN = Pattern.compile("timeConvert\\('(\\d+)'\\)");
    private static final Pattern TAG_PATTERN = Pattern.compile("<[^>]+>");

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    @Override
    public List<TopicArticle> searchArticles(String analysisId, String keyword, String range) {
        try {
            String encodedKeyword = URLEncoder.encode(keyword, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder(URI.create(SEARCH_URL.formatted(encodedKeyword)))
                    .timeout(Duration.ofSeconds(12))
                    .header("User-Agent", USER_AGENT)
                    .header("Referer", "https://weixin.sogou.com/")
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() >= 400) {
                throw new IllegalArgumentException("真实搜索返回异常状态码：" + response.statusCode());
            }
            List<TopicArticle> articles = parseArticles(analysisId, response.body());
            if (articles.isEmpty()) {
                throw new IllegalArgumentException("没有搜索到公开公众号文章，可能被搜索源风控或关键词过窄。");
            }
            return articles;
        } catch (IllegalArgumentException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalArgumentException("真实选题数据获取失败：" + exception.getMessage(), exception);
        }
    }

    private List<TopicArticle> parseArticles(String analysisId, String html) {
        List<TopicArticle> articles = new ArrayList<>();
        Matcher itemMatcher = ITEM_PATTERN.matcher(html == null ? "" : html);
        while (itemMatcher.find() && articles.size() < 10) {
            String item = itemMatcher.group();
            Matcher titleMatcher = TITLE_LINK_PATTERN.matcher(item);
            if (!titleMatcher.find()) {
                continue;
            }
            String url = normalizeUrl(decodeHtml(titleMatcher.group(1)));
            String title = cleanText(titleMatcher.group(2));
            if (title.isBlank() || url.isBlank()) {
                continue;
            }
            String summary = matchClean(SUMMARY_PATTERN, item);
            String account = matchClean(ACCOUNT_PATTERN, item);
            Instant publishedAt = matchPublishedAt(item);
            articles.add(new TopicArticle(
                    IdGenerator.next("ta"),
                    analysisId,
                    title,
                    url,
                    account,
                    0,
                    0,
                    0,
                    0,
                    publishedAt,
                    summary
            ));
        }
        return articles;
    }

    private String matchClean(Pattern pattern, String value) {
        Matcher matcher = pattern.matcher(value);
        return matcher.find() ? cleanText(matcher.group(1)) : "";
    }

    private Instant matchPublishedAt(String value) {
        Matcher matcher = TIME_PATTERN.matcher(value);
        if (!matcher.find()) {
            return Instant.now();
        }
        try {
            return Instant.ofEpochSecond(Long.parseLong(matcher.group(1)));
        } catch (NumberFormatException exception) {
            return Instant.now();
        }
    }

    private String normalizeUrl(String href) {
        if (href == null || href.isBlank()) {
            return "";
        }
        if (href.startsWith("//")) {
            return "https:" + href;
        }
        if (href.startsWith("/")) {
            return "https://weixin.sogou.com" + href;
        }
        return href;
    }

    private String cleanText(String html) {
        return decodeHtml(TAG_PATTERN.matcher(html == null ? "" : html).replaceAll(""))
                .replaceAll("\\s+", " ")
                .trim();
    }

    private String decodeHtml(String value) {
        return value == null ? "" : value
                .replace("&amp;", "&")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&ldquo;", "“")
                .replace("&rdquo;", "”")
                .replace("&mdash;", "—")
                .replace("&nbsp;", " ");
    }
}
