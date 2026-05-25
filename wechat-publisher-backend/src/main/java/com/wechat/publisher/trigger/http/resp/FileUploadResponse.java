package com.wechat.publisher.trigger.http.resp;

/**
 * 文件上传响应。
 *
 * @param url 可访问 URL
 * @param objectKey OSS 对象 key
 * @param originalFilename 原始文件名
 * @param contentType MIME 类型
 * @param size 文件大小
 */
public record FileUploadResponse(String url, String objectKey, String originalFilename, String contentType, long size) {
}
