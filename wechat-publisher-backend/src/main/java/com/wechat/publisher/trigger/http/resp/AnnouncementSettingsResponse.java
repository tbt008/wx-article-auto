package com.wechat.publisher.trigger.http.resp;

import com.wechat.publisher.common.model.SystemAnnouncement;
import java.util.List;

/**
 * 系统公告配置响应。
 *
 * @param enabled       是否启用公告展示
 * @param announcements 公告列表
 */
public record AnnouncementSettingsResponse(
        boolean enabled,
        List<SystemAnnouncement> announcements
) {
}
