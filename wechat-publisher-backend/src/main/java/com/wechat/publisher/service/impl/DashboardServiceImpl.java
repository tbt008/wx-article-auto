package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.repository.ArticleRepository;
import com.wechat.publisher.adapter.repository.ArticleTemplateRepository;
import com.wechat.publisher.adapter.repository.ChangeLogRepository;
import com.wechat.publisher.adapter.repository.PublishRecordRepository;
import com.wechat.publisher.adapter.repository.WechatAccountRepository;
import com.wechat.publisher.common.model.ChangeLog;
import com.wechat.publisher.common.util.UserIds;
import com.wechat.publisher.service.DashboardService;
import com.wechat.publisher.trigger.http.resp.DashboardResponse;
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
    public DashboardResponse dashboard(Long userId) {
        Long owner = normalizeUserId(userId);
        return new DashboardResponse(
                articleRepository.countByUserId(owner),
                articleRepository.countByUserIdAndStatus(owner, "DRAFT"),
                articleRepository.countByUserIdAndStatus(owner, "PUBLISHED"),
                accountRepository.findByUserId(owner).size(),
                templateRepository.findByUserId(owner).size()
        );
    }

    @Override
    public List<ChangeLog> changeLogs() {
        return changeLogRepository.findRecent();
    }

    private Long normalizeUserId(Long userId) {
        return UserIds.normalize(userId);
    }
}
