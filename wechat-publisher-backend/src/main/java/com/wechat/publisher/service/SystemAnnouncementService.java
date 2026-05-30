package com.wechat.publisher.service;

import com.wechat.publisher.common.model.SystemAnnouncement;
import com.wechat.publisher.trigger.http.resp.AnnouncementSettingsResponse;
import java.util.List;

/**
 * 系统公告服务，负责全局公告的读取、校验和保存。
 */
public interface SystemAnnouncementService {

    /**
     * 获取完整公告配置，供管理页编辑。
     *
     * @return 完整公告配置
     */
    AnnouncementSettingsResponse settings();

    /**
     * 获取前台可见公告，停用时返回空列表。
     *
     * @return 可见公告配置
     */
    AnnouncementSettingsResponse visible();

    /**
     * 保存公告配置。
     *
     * @param enabled       是否启用公告展示
     * @param announcements 待保存公告列表
     * @return 保存后的规范化配置
     */
    AnnouncementSettingsResponse save(boolean enabled, List<SystemAnnouncement> announcements);
}
