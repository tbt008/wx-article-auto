package com.example.demo.service;

import com.example.demo.common.model.ArticleTemplate;
import com.example.demo.trigger.http.req.SaveTemplateRequest;
import java.util.List;

/**
 * 排版模板领域服务。
 */
public interface ArticleTemplateService {

    /**
     * 保存排版模板。
     *
     * @param request 保存请求
     * @return 保存后的模板
     */
    ArticleTemplate save(SaveTemplateRequest request);

    /**
     * 查询模板列表。
     *
     * @return 模板列表
     */
    List<ArticleTemplate> list();

    /**
     * 根据 ID 查询模板；ID 为空时优先返回默认模板。
     *
     * @param id 模板 ID
     * @return 模板
     */
    ArticleTemplate requireTemplate(String id);
}
