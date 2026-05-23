package com.example.demo.adapter.port;

import com.example.demo.common.model.WechatAccount;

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
     * @param thumbMediaId     封面素材 media_id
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
     * 草稿提交结果。
     *
     * @param mediaId 微信草稿 media_id
     * @param message 结果说明
     * @param mock    是否为本地模拟结果
     */
    record DraftResult(String mediaId, String message, boolean mock) {
    }
}
