package com.wechat.publisher.infrastructure.adapter.port;

import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.common.model.WechatAccount;
import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.ObjectMapper;

/**
 * 微信草稿箱 HTTP 适配器。所有发布都走真实微信接口，缺少配置或微信返回错误时直接失败。
 */
@Component
public class WechatDraftHttpAdapter implements WechatDraftPort {

    private static final Pattern IMAGE_SRC_PATTERN = Pattern.compile("\\bsrc=\"([^\"]+)\"");

    private final RestClient restClient = RestClient.create();
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(12)).build();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public DraftResult addDraft(
            WechatAccount account,
            String title,
            String author,
            String digest,
            String contentHtml,
            String thumbMediaId,
            String contentSourceUrl
    ) {
        requireWechatConfig(account);

        String accessToken = fetchAccessToken(account);
        String realThumbMediaId = resolveThumbMediaId(thumbMediaId, accessToken);
        String processedHtml = uploadAndReplaceBodyImages(contentHtml, accessToken);
        Map<String, Object> article = Map.of(
                "title", title,
                "author", nullToEmpty(author),
                "digest", nullToEmpty(digest),
                "content", processedHtml,
                "content_source_url", nullToEmpty(contentSourceUrl),
                "thumb_media_id", realThumbMediaId,
                "show_cover_pic", 1,
                "need_open_comment", 0,
                "only_fans_can_comment", 0
        );
        Map<String, Object> body = Map.of("articles", List.of(article));
        Map<?, ?> response = postWechatJson(
                "https://api.weixin.qq.com/cgi-bin/draft/add?access_token=%s".formatted(urlEncode(accessToken)),
                body,
                "微信草稿接口调用失败"
        );

        Object mediaId = response == null ? null : response.get("media_id");
        if (mediaId == null) {
            throw new IllegalStateException("微信草稿接口未返回 media_id：" + response);
        }
        return new DraftResult(String.valueOf(mediaId), "微信草稿箱创建成功");
    }

    @Override
    public String uploadCoverMaterial(WechatAccount account, InputStream inputStream, String filename, String contentType) {
        requireWechatConfig(account);
        String accessToken = fetchAccessToken(account);
        try {
            return uploadImageMaterial(inputStream.readAllBytes(), safeFilename(filename), contentType, accessToken);
        } catch (IOException exception) {
            throw new IllegalArgumentException("封面图片读取失败：" + exception.getMessage(), exception);
        }
    }

    @Override
    public String uploadContentImage(WechatAccount account, InputStream inputStream, String filename, String contentType) {
        requireWechatConfig(account);
        String accessToken = fetchAccessToken(account);
        try {
            return uploadBodyImage(inputStream.readAllBytes(), safeFilename(filename), contentType, accessToken);
        } catch (IOException exception) {
            throw new IllegalArgumentException("正文图片读取失败：" + exception.getMessage(), exception);
        }
    }

    @Override
    public MaterialContent getMaterialContent(WechatAccount account, String mediaId) {
        requireWechatConfig(account);
        if (mediaId == null || mediaId.isBlank()) {
            throw new IllegalArgumentException("微信素材 media_id 不能为空");
        }
        String accessToken = fetchAccessToken(account);
        Map<String, Object> body = Map.of("media_id", mediaId);
        HttpRequest request;
        try {
            request = HttpRequest.newBuilder(URI.create("https://api.weixin.qq.com/cgi-bin/material/get_material?access_token=%s".formatted(urlEncode(accessToken))))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json; charset=UTF-8")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();
        } catch (Exception exception) {
            throw new IllegalStateException("微信素材预览请求构建失败：" + exception.getMessage(), exception);
        }
        try {
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("微信素材预览失败：HTTP " + response.statusCode());
            }
            String contentType = response.headers().firstValue("Content-Type").orElse("application/octet-stream");
            if (!contentType.toLowerCase().startsWith("image/")) {
                String text = new String(response.body(), StandardCharsets.UTF_8);
                throw new IllegalStateException("微信素材预览失败：" + text);
            }
            return new MaterialContent(response.body(), contentType);
        } catch (IOException exception) {
            throw new IllegalStateException("微信素材预览失败：" + exception.getMessage(), exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("微信素材预览请求被中断", exception);
        }
    }

    @Override
    public MaterialContent getImageUrlContent(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank() || !isUrl(imageUrl)) {
            throw new IllegalArgumentException("微信图片 URL 不合法");
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(imageUrl))
                    .timeout(Duration.ofSeconds(20))
                    .header("User-Agent", "Mozilla/5.0 WechatPublisher/1.0")
                    .GET()
                    .build();
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("微信图片 URL 代理预览失败：HTTP " + response.statusCode());
            }
            String contentType = response.headers().firstValue("Content-Type").orElse("application/octet-stream");
            if (!contentType.toLowerCase().startsWith("image/")) {
                throw new IllegalStateException("微信图片 URL 代理预览失败：返回内容不是图片");
            }
            return new MaterialContent(response.body(), contentType);
        } catch (IOException exception) {
            throw new IllegalStateException("微信图片 URL 代理预览失败：" + exception.getMessage(), exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("微信图片 URL 代理预览请求被中断", exception);
        }
    }

    private void requireWechatConfig(WechatAccount account) {
        if (account.appId() == null || account.appId().isBlank()) {
            throw new IllegalArgumentException("缺少微信公众号 AppID，无法真实推送草稿");
        }
        if (account.appSecret() == null || account.appSecret().isBlank()) {
            throw new IllegalArgumentException("缺少微信公众号 AppSecret，无法真实推送草稿");
        }
    }

    private String resolveThumbMediaId(String thumbMediaId, String accessToken) {
        if (thumbMediaId == null || thumbMediaId.isBlank()) {
            throw new IllegalArgumentException("缺少封面图片或微信封面素材 thumb_media_id，无法真实推送草稿");
        }
        if (isUrl(thumbMediaId)) {
            throw new IllegalArgumentException("封面必须先上传到公众号素材库，不能在发布时使用网络图片 URL");
        }
        return thumbMediaId;
    }

    private boolean isUrl(String value) {
        return value.startsWith("http://") || value.startsWith("https://");
    }

    private String uploadImageMaterial(byte[] imageBytes, String filename, String contentType, String accessToken) {
        Map<?, ?> response = postWechatMultipart(
                "https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=%s&type=image".formatted(accessToken),
                imageBytes,
                safeFilename(filename),
                safeContentType(contentType),
                "微信封面素材上传失败"
        );
        Object mediaId = response == null ? null : response.get("media_id");
        if (mediaId == null) {
            throw new IllegalStateException("微信封面素材上传失败：" + response);
        }
        return String.valueOf(mediaId);
    }

    private String uploadAndReplaceBodyImages(String html, String accessToken) {
        Matcher matcher = IMAGE_SRC_PATTERN.matcher(html);
        Map<String, String> replacements = new LinkedHashMap<>();
        while (matcher.find()) {
            String source = matcher.group(1);
            if (shouldUploadBodyImage(source) && !replacements.containsKey(source)) {
                replacements.put(source, uploadBodyImage(source, accessToken));
            }
        }
        String processed = html;
        for (Map.Entry<String, String> entry : replacements.entrySet()) {
            processed = processed.replace(entry.getKey(), entry.getValue());
        }
        return processed;
    }

    private boolean shouldUploadBodyImage(String source) {
        if (source == null || source.isBlank() || source.startsWith("data:")) {
            return false;
        }
        if (!isUrl(source)) {
            throw new IllegalArgumentException("正文图片不是可下载 URL，无法上传到微信 CDN：" + source);
        }
        return !source.contains("mmbiz.qpic.cn")
                && !source.contains("mmbiz.qlogo.cn")
                && !source.contains("res.wx.qq.com");
    }

    private String uploadBodyImage(String imageUrl, String accessToken) {
        byte[] imageBytes = downloadImage(imageUrl);
        return uploadBodyImage(imageBytes, filenameFromUrl(imageUrl), "image/png", accessToken);
    }

    private String uploadBodyImage(byte[] imageBytes, String filename, String contentType, String accessToken) {
        Map<?, ?> response = postWechatMultipart(
                "https://api.weixin.qq.com/cgi-bin/media/uploadimg?access_token=%s".formatted(accessToken),
                imageBytes,
                safeFilename(filename),
                safeContentType(contentType),
                "正文图片上传微信 CDN 失败"
        );
        Object url = response == null ? null : response.get("url");
        if (url == null) {
            throw new IllegalStateException("正文图片上传微信 CDN 失败：" + response);
        }
        return String.valueOf(url);
    }

    private String safeContentType(String contentType) {
        return contentType == null || contentType.isBlank() ? "image/png" : contentType;
    }

    private Map<?, ?> postWechatMultipart(String url, byte[] imageBytes, String filename, String contentType, String failurePrefix) {
        String boundary = "----WechatPublisherBoundary" + UUID.randomUUID().toString().replace("-", "");
        byte[] body = multipartBody(boundary, imageBytes, filename, contentType);
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("%s：HTTP %s，%s".formatted(failurePrefix, response.statusCode(), response.body()));
            }
            return objectMapper.readValue(response.body(), Map.class);
        } catch (IOException exception) {
            throw new IllegalStateException(failurePrefix + "：响应解析失败 " + exception.getMessage(), exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(failurePrefix + "：请求被中断", exception);
        }
    }

    private Map<?, ?> postWechatJson(String url, Map<String, Object> body, String failurePrefix) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json; charset=UTF-8")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();
            return sendWechatJson(request, failurePrefix);
        } catch (Exception exception) {
            throw new IllegalStateException(failurePrefix + "：请求构建失败 " + exception.getMessage(), exception);
        }
    }

    private Map<?, ?> getWechatJson(String url, String failurePrefix) {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(20))
                .GET()
                .build();
        return sendWechatJson(request, failurePrefix);
    }

    private Map<?, ?> sendWechatJson(HttpRequest request, String failurePrefix) {
        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("%s：HTTP %s，%s".formatted(failurePrefix, response.statusCode(), response.body()));
            }
            return objectMapper.readValue(response.body(), Map.class);
        } catch (IOException exception) {
            throw new IllegalStateException(failurePrefix + "：响应解析失败 " + exception.getMessage(), exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(failurePrefix + "：请求被中断", exception);
        }
    }

    private byte[] multipartBody(String boundary, byte[] imageBytes, String filename, String contentType) {
        String safeName = safeFilename(filename);
        String header = "--%s\r\nContent-Disposition: form-data; name=\"media\"; filename=\"%s\"\r\nContent-Type: %s\r\n\r\n"
                .formatted(boundary, safeName.replace("\"", ""), contentType);
        String footer = "\r\n--%s--\r\n".formatted(boundary);
        byte[] headerBytes = header.getBytes(StandardCharsets.UTF_8);
        byte[] footerBytes = footer.getBytes(StandardCharsets.UTF_8);
        byte[] body = new byte[headerBytes.length + imageBytes.length + footerBytes.length];
        System.arraycopy(headerBytes, 0, body, 0, headerBytes.length);
        System.arraycopy(imageBytes, 0, body, headerBytes.length, imageBytes.length);
        System.arraycopy(footerBytes, 0, body, headerBytes.length + imageBytes.length, footerBytes.length);
        return body;
    }

    private byte[] downloadImage(String imageUrl) {
        try {
            byte[] body = restClient.get()
                    .uri(URI.create(imageUrl))
                    .retrieve()
                    .body(byte[].class);
            if (body == null || body.length == 0) {
                throw new IllegalStateException("封面图片下载为空：" + imageUrl);
            }
            return body;
        } catch (RestClientException ex) {
            throw new IllegalStateException("封面图片下载失败：" + imageUrl, ex);
        }
    }

    private String filenameFromUrl(String imageUrl) {
        String path = URI.create(imageUrl).getPath();
        int slash = path == null ? -1 : path.lastIndexOf('/');
        String filename = slash >= 0 ? path.substring(slash + 1) : path;
        return safeFilename(filename);
    }

    private String safeFilename(String filename) {
        return filename == null || filename.isBlank() ? "cover.jpg" : filename;
    }

    private String fetchAccessToken(WechatAccount account) {
        Map<?, ?> response = getWechatJson(
                "https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=%s&secret=%s"
                        .formatted(urlEncode(account.appId()), urlEncode(account.appSecret())),
                "获取微信 access_token 失败"
        );
        Object token = response == null ? null : response.get("access_token");
        if (token == null) {
            throw new IllegalStateException("获取微信 access_token 失败：" + response);
        }
        return String.valueOf(token);
    }

    private String urlEncode(String value) {
        return URLEncoder.encode(value == null ? "" : value, StandardCharsets.UTF_8);
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private static final class NamedByteArrayResource extends ByteArrayResource {

        private final String filename;

        private NamedByteArrayResource(byte[] byteArray, String filename) {
            super(byteArray);
            this.filename = filename;
        }

        @Override
        public String getFilename() {
            return filename;
        }
    }
}
