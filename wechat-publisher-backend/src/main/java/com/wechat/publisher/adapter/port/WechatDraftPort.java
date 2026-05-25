package com.wechat.publisher.adapter.port;

import com.wechat.publisher.common.model.WechatAccount;
import java.io.InputStream;

/**
 * 微信草稿箱外部能力端口，屏蔽 access_token、素材接口和 HTTP 协议细节。
 */
public interface WechatDraftPort {

    /**
     * 新增公众号草稿。
     *
     * @param account          公众号账号
     * @param title            标题
     * @param author           作者
     * @param digest           摘要
     * @param contentHtml      公众号正文 HTML
     * @param thumbMediaId     封面素材 media_id、网络图片 URL 或本地可访问图片引用
     * @param contentSourceUrl 原文链接
     * @return 草稿提交结果
     */
    DraftResult addDraft(
            WechatAccount account,
            String title,
            String author,
            String digest,
            String contentHtml,
            String thumbMediaId,
            String contentSourceUrl
    );

    /**
     * 上传封面图片为微信永久图片素材。
     *
     * @param account     公众号账号
     * @param inputStream 图片内容
     * @param filename    文件名
     * @param contentType MIME 类型
     * @return 微信永久素材 media_id
     */
    String uploadCoverMaterial(WechatAccount account, InputStream inputStream, String filename, String contentType);

    /**
     * 草稿提交结果。
     *
     * @param mediaId 微信草稿 media_id
     * @param message 结果说明
     */
    record DraftResult(String mediaId, String message) {
    }
}
