package com.example.demo.infrastructure.adapter.port;

import com.example.demo.adapter.port.WechatDraftPort;
import com.example.demo.common.model.WechatAccount;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * 微信草稿箱 HTTP 适配器。配置完整账号和封面素材后走真实微信接口，否则返回模拟结果方便本地开发。
 */
@Component
public class WechatDraftHttpAdapter implements WechatDraftPort {

    private final RestClient restClient = RestClient.create();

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
        if (isMockMode(account, thumbMediaId)) {
            return new DraftResult("mock_draft_" + System.currentTimeMillis(), "本地模拟草稿已创建；配置 AppSecret 与 thumbMediaId 后会调用微信接口。", true);
        }

        String accessToken = fetchAccessToken(account);
        Map<String, Object> article = Map.of(
                "title", title,
                "author", nullToEmpty(author),
                "digest", nullToEmpty(digest),
                "content", contentHtml,
                "content_source_url", nullToEmpty(contentSourceUrl),
                "thumb_media_id", thumbMediaId,
                "need_open_comment", 0,
                "only_fans_can_comment", 0
        );
        Map<String, Object> body = Map.of("articles", List.of(article));
        Map<?, ?> response = restClient.post()
                .uri("https://api.weixin.qq.com/cgi-bin/draft/add?access_token={accessToken}", accessToken)
                .body(body)
                .retrieve()
                .body(Map.class);

        Object mediaId = response == null ? null : response.get("media_id");
        if (mediaId == null) {
            throw new IllegalStateException("微信草稿接口未返回 media_id：" + response);
        }
        return new DraftResult(String.valueOf(mediaId), "微信草稿箱创建成功", false);
    }

    private boolean isMockMode(WechatAccount account, String thumbMediaId) {
        return account.appId() == null
                || account.appId().isBlank()
                || account.appSecret() == null
                || account.appSecret().isBlank()
                || thumbMediaId == null
                || thumbMediaId.isBlank();
    }

    private String fetchAccessToken(WechatAccount account) {
        Map<?, ?> response = restClient.get()
                .uri("https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid={appId}&secret={secret}", account.appId(), account.appSecret())
                .retrieve()
                .body(Map.class);
        Object token = response == null ? null : response.get("access_token");
        if (token == null) {
            throw new IllegalStateException("获取微信 access_token 失败：" + response);
        }
        return String.valueOf(token);
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }
}
