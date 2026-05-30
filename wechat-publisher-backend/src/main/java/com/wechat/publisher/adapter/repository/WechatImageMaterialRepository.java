package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.WechatImageMaterial;
import java.util.List;
import java.util.Optional;

/**
 * 微信图片素材映射仓储，记录微信素材 ID、正文图片 URL 与前端可显示性探测结果。
 */
public interface WechatImageMaterialRepository {

    /**
     * 保存或更新微信图片素材映射。
     *
     * @param material 素材映射
     * @return 保存后的素材映射
     */
    WechatImageMaterial save(WechatImageMaterial material);

    /**
     * 查询单条素材映射。
     *
     * @param id 素材记录 ID
     * @return 素材映射
     */
    Optional<WechatImageMaterial> findById(String id);

    /**
     * 查询某公众号账号下的图片素材。
     *
     * @param userId    用户 ID
     * @param accountId 公众号账号 ID
     * @return 素材列表
     */
    List<WechatImageMaterial> findByAccountId(Long userId, String accountId);

    /**
     * 删除单条微信图片素材映射。
     *
     * @param id 素材记录 ID
     */
    void deleteById(String id);

    /**
     * 删除某公众号账号下的素材映射，通常随账号删除清理。
     *
     * @param accountId 公众号账号 ID
     */
    void deleteByAccountId(String accountId);
}
