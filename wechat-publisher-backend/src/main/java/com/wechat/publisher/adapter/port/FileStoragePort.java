package com.wechat.publisher.adapter.port;

import java.io.InputStream;

/**
 * 文件存储端口。上层只关心上传和删除，不暴露 OSS SDK 对象。
 */
public interface FileStoragePort {

    /**
     * 上传文件并返回可访问 URL。
     *
     * @param objectKey 对象存储路径
     * @param inputStream 文件流
     * @param contentType 文件 MIME 类型
     * @return 可访问 URL 或签名 URL
     */
    String upload(String objectKey, InputStream inputStream, String contentType);

    /**
     * 删除指定 URL 或对象 key 对应的文件。
     *
     * @param fileUrl 文件 URL 或对象 key
     * @return 删除是否成功
     */
    boolean delete(String fileUrl);
}
