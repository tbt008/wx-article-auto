package com.example.demo.service.impl;

import com.example.demo.adapter.repository.ArticleRepository;
import com.example.demo.adapter.repository.ArticleTemplateRepository;
import com.example.demo.adapter.repository.ChangeLogRepository;
import com.example.demo.adapter.repository.PublishRecordRepository;
import com.example.demo.adapter.repository.WechatAccountRepository;
import com.example.demo.common.model.ChangeLog;
import com.example.demo.service.DashboardService;
import com.example.demo.trigger.http.resp.DashboardResponse;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * 后台首页服务实现。
 */
@Service
public class DashboardServiceImpl implements DashboardService {

    private final ArticleRepository articleRepository;
    private final PublishRecordRepository publishRecordRepository;
    private final WechatAccountRepository accountRepository;
    private final ArticleTemplateRepository templateRepository;
    private final ChangeLogRepository changeLogRepository;

    public DashboardServiceImpl(
            ArticleRepository articleRepository,
            PublishRecordRepository publishRecordRepository,
            WechatAccountRepository accountRepository,
            ArticleTemplateRepository templateRepository,
            ChangeLogRepository changeLogRepository
    ) {
        this.articleRepository = articleRepository;
        this.publishRecordRepository = publishRecordRepository;
        this.accountRepository = accountRepository;
        this.templateRepository = templateRepository;
        this.changeLogRepository = changeLogRepository;
    }

    @Override
    public DashboardResponse dashboard() {
        return new DashboardResponse(
                articleRepository.countAll(),
                articleRepository.countByStatus("DRAFT"),
                articleRepository.countByStatus("PUBLISHED"),
                accountRepository.findAll().size(),
                templateRepository.findAll().size()
        );
    }

    @Override
    public List<ChangeLog> changeLogs() {
        return changeLogRepository.findRecent();
    }
}
