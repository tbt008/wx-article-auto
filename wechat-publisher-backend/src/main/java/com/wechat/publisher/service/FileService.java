package com.wechat.publisher.service;

import com.wechat.publisher.trigger.http.resp.FileUploadResponse;
import org.springframework.web.multipart.MultipartFile;

/**
 * 文件服务，负责上传前校验和存储目录规范。
 */
public interface FileService {

    /**
     * 上传图片或视频文件。
     *
     * @param file multipart 文件
     * @param directory 业务目录
     * @return 上传结果
     */
    FileUploadResponse upload(MultipartFile file, String directory);

    /**
     * 删除存储中的文件。
     *
     * @param fileUrl 文件 URL 或 key
     * @return 删除是否成功
     */
    boolean delete(String fileUrl);
}
