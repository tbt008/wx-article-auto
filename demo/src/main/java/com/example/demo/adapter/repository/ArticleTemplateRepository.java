package com.example.demo.adapter.repository;

import com.example.demo.common.model.ArticleTemplate;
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
     * 查询默认模板。
     *
     * @return 默认模板
     */
    Optional<ArticleTemplate> findDefault();
}
