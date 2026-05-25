package com.wechat.publisher.trigger.http.req;

/**
 * 新建选题分析请求。
 */
public record CreateTopicAnalysisRequest(String keyword, String range) {
}
