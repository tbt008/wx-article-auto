package com.wechat.publisher.trigger.http.req;

/**
 * 前端图片显示探测结果。探测发生在真实浏览器环境，因此由前端回写判定结果。
 *
 * @param displayStatus 显示状态，例如 wechat_url_ok、wechat_url_blocked、wechat_url_timeout、proxy_preview_ok
 * @param probeMessage  探测说明
 */
public record UpdateImageProbeRequest(String displayStatus, String probeMessage) {
}
