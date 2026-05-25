package com.wechat.publisher.service;

import com.wechat.publisher.common.model.ChangeLog;
import com.wechat.publisher.trigger.http.resp.DashboardResponse;
import java.util.List;

/**
 * 后台首页和辅助信息服务。
 */
public interface DashboardService {

    DashboardResponse dashboard();

    DashboardResponse dashboard(Long userId);

    List<ChangeLog> changeLogs();
}
