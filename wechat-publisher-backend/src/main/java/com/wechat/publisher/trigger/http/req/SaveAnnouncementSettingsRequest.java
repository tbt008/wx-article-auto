package com.wechat.publisher.trigger.http.req;

import com.wechat.publisher.common.model.SystemAnnouncement;
import java.util.List;

/**
 * 保存系统公告配置请求。
 *
 * @param enabled       是否启用公告展示
 * @param announcements 公告列表
 */
public record SaveAnnouncementSettingsRequest(
        boolean enabled,
        List<SystemAnnouncement> announcements
) {
}
