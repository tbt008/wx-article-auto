package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.port.FileStoragePort;
import com.wechat.publisher.service.FileService;
import com.wechat.publisher.trigger.http.resp.FileUploadResponse;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 文件服务实现。沿用 redbookend 的图片/视频类型和大小限制，并统一生成 OSS 对象 key。
 */
@Service
public class FileServiceImpl implements FileService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of("image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp");
    private static final Set<String> ALLOWED_VIDEO_TYPES = Set.of("video/mp4", "video/mpeg", "video/webm", "video/quicktime");
    private static final List<String> SAFE_DIRECTORIES = List.of("images", "avatar", "article", "cover", "video", "wechat");
    private static final long MAX_IMAGE_SIZE = 10L * 1024 * 1024;
    private static final long MAX_VIDEO_SIZE = 100L * 1024 * 1024;

    private final FileStoragePort fileStoragePort;

    public FileServiceImpl(FileStoragePort fileStoragePort) {
        this.fileStoragePort = fileStoragePort;
    }

    @Override
    public FileUploadResponse upload(MultipartFile file, String directory) {
        String normalizedDirectory = normalizeDirectory(directory);
        validateFile(file, normalizedDirectory);
        String objectKey = normalizedDirectory + "/" + UUID.randomUUID().toString().replace("-", "") + extension(file.getOriginalFilename());
        try {
            String url = fileStoragePort.upload(objectKey, file.getInputStream(), file.getContentType());
            return new FileUploadResponse(url, objectKey, file.getOriginalFilename(), file.getContentType(), file.getSize());
        } catch (IOException exception) {
            throw new IllegalArgumentException("文件读取失败：" + exception.getMessage(), exception);
        }
    }

    @Override
    public boolean delete(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) {
            throw new IllegalArgumentException("文件地址不能为空");
        }
        return fileStoragePort.delete(fileUrl);
    }

    private static void validateFile(MultipartFile file, String directory) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("文件不能为空");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        boolean video = "video".equals(directory);
        if (video) {
            if (file.getSize() > MAX_VIDEO_SIZE) {
                throw new IllegalArgumentException("视频大小不能超过100MB");
            }
            if (!ALLOWED_VIDEO_TYPES.contains(contentType)) {
                throw new IllegalArgumentException("不支持的视频格式，仅支持 MP4、MPEG、WebM、MOV 格式");
            }
            return;
        }
        if (file.getSize() > MAX_IMAGE_SIZE) {
            throw new IllegalArgumentException("图片大小不能超过10MB");
        }
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("不支持的图片格式，仅支持 JPG、PNG、GIF、WebP 格式");
        }
    }

    private static String normalizeDirectory(String directory) {
        if (directory == null || directory.isBlank()) {
            return "images";
        }
        String normalized = directory.trim().replaceAll("[^a-zA-Z0-9_-]", "");
        if (SAFE_DIRECTORIES.contains(normalized)) {
            return normalized;
        }
        return "images";
    }

    private static String extension(String originalFilename) {
        if (originalFilename == null || !originalFilename.contains(".")) {
            return "";
        }
        return originalFilename.substring(originalFilename.lastIndexOf(".")).replaceAll("[^a-zA-Z0-9.]", "");
    }
}
