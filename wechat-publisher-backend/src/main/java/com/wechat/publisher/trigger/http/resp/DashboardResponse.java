package com.wechat.publisher.trigger.http.resp;

/**
 * 后台首页统计响应。
 */
public record DashboardResponse(
        long articleCount,
        long draftCount,
        long publishedCount,
        long accountCount,
        long templateCount
) {
}
