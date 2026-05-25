package com.wechat.publisher.infrastructure.adapter.port;

import com.aliyun.oss.OSS;
import com.aliyun.oss.OSSClientBuilder;
import com.aliyun.oss.model.GeneratePresignedUrlRequest;
import com.aliyun.oss.model.ObjectMetadata;
import com.wechat.publisher.adapter.port.FileStoragePort;
import com.wechat.publisher.config.OssProperties;
import java.io.InputStream;
import java.net.URI;
import java.net.URL;
import java.time.Duration;
import java.util.Date;
import org.springframework.stereotype.Component;

/**
 * 阿里云 OSS 文件存储适配器，负责 SDK 调用、签名 URL 生成和对象 key 解析。
 */
@Component
public class AliyunOssFileStorageAdapter implements FileStoragePort {

    private static final Duration SIGNED_URL_TTL = Duration.ofDays(365);

    private final OssProperties properties;

    public AliyunOssFileStorageAdapter(OssProperties properties) {
        this.properties = properties;
    }

    @Override
    public String upload(String objectKey, InputStream inputStream, String contentType) {
        ensureEnabled();
        OSS ossClient = newClient();
        try {
            ObjectMetadata metadata = new ObjectMetadata();
            if (contentType != null && !contentType.isBlank()) {
                metadata.setContentType(contentType);
            }
            ossClient.putObject(properties.getBucketName(), objectKey, inputStream, metadata);
            if (properties.getBaseUrl() != null && !properties.getBaseUrl().isBlank()) {
                return properties.getBaseUrl().replaceAll("/+$", "") + "/" + objectKey;
            }
            GeneratePresignedUrlRequest request = new GeneratePresignedUrlRequest(properties.getBucketName(), objectKey);
            request.setExpiration(new Date(System.currentTimeMillis() + SIGNED_URL_TTL.toMillis()));
            URL signedUrl = ossClient.generatePresignedUrl(request);
            return signedUrl.toString();
        } finally {
            ossClient.shutdown();
        }
    }

    @Override
    public boolean delete(String fileUrl) {
        ensureEnabled();
        String objectKey = extractObjectKey(fileUrl);
        if (objectKey == null || objectKey.isBlank()) {
            return false;
        }
        OSS ossClient = newClient();
        try {
            ossClient.deleteObject(properties.getBucketName(), objectKey);
            return true;
        } finally {
            ossClient.shutdown();
        }
    }

    private OSS newClient() {
        return new OSSClientBuilder().build(properties.getEndpoint(), properties.getAccessKeyId(), properties.getAccessKeySecret());
    }

    private void ensureEnabled() {
        if (!properties.enabled()) {
            throw new IllegalStateException("阿里云 OSS 未配置，请设置 ALIYUN_OSS_ENDPOINT、ALIYUN_OSS_ACCESS_KEY_ID、ALIYUN_OSS_ACCESS_KEY_SECRET、ALIYUN_OSS_BUCKET_NAME");
        }
    }

    private String extractObjectKey(String fileUrl) {
        String baseUrl = properties.getBaseUrl();
        if (baseUrl != null && !baseUrl.isBlank() && fileUrl.startsWith(baseUrl)) {
            return fileUrl.substring(baseUrl.length()).replaceFirst("^/+", "");
        }
        try {
            URI uri = URI.create(fileUrl);
            String path = uri.getPath();
            return path == null ? fileUrl : path.replaceFirst("^/+", "");
        } catch (Exception ignored) {
            return fileUrl;
        }
    }
}
