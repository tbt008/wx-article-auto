package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.ArticleTemplate;
import java.util.List;
import java.util.Optional;

/**
 * 排版模板仓储端口。
 */
public interface ArticleTemplateRepository {

    /**
     * 保存模板。
     *
     * @param template 模板配置
     * @return 保存后的模板
     */
    ArticleTemplate save(ArticleTemplate template);

    /**
     * 按 ID 查询模板。
     *
     * @param id 模板 ID
     * @return 模板配置
     */
    Optional<ArticleTemplate> findById(String id);

    /**
     * 查询全部模板。
     *
     * @return 模板列表
     */
    List<ArticleTemplate> findAll();

    /**
     * 查询指定用户可见模板，包含当前用户模板和系统默认模板。
     *
     * @param userId 用户 ID
     * @return 模板列表
     */
    List<ArticleTemplate> findByUserId(Long userId);

    /**
     * 查询默认模板。
     *
     * @return 默认模板
     */
    Optional<ArticleTemplate> findDefault();

    /**
     * 按 ID 删除模板。
     *
     * @param id 模板 ID
     */
    void deleteById(String id);
}
