package com.wechat.publisher.service;

import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.common.model.WechatImageMaterial;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

/**
 * 微信图片素材服务，负责图片直传微信、素材映射记录和网站预览降级。
 */
public interface WechatImageMaterialService {

    /**
     * 上传图片到微信存储并记录映射。正文图返回微信 URL，封面图返回永久素材 media_id。
     *
     * @param userId    用户 ID
     * @param accountId 公众号账号 ID
     * @param usageType 用途，content 或 cover
     * @param file      图片文件
     * @return 素材映射
     */
    WechatImageMaterial upload(Long userId, String accountId, String usageType, MultipartFile file);

    /**
     * 查询公众号账号下的微信图片素材。
     *
     * @param userId    用户 ID
     * @param accountId 公众号账号 ID
     * @return 素材列表
     */
    List<WechatImageMaterial> list(Long userId, String accountId);

    /**
     * 回写前端真实图片加载探测结果。
     *
     * @param materialId    素材记录 ID
     * @param displayStatus 显示状态
     * @param probeMessage  探测说明
     * @return 更新后的素材映射
     */
    WechatImageMaterial updateProbe(String materialId, String displayStatus, String probeMessage);

    /**
     * 删除单条微信图片素材映射。该操作只清理本地后台记录，不删除微信远端素材。
     *
     * @param materialId 素材记录 ID
     */
    void delete(String materialId);

    /**
     * 读取永久素材内容，用作微信 URL 无法在网站显示时的代理预览。
     *
     * @param materialId 素材记录 ID
     * @return 微信永久素材内容
     */
    WechatDraftPort.MaterialContent preview(String materialId);
}
