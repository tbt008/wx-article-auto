package com.example.demo.service;

import com.example.demo.common.model.ChangeLog;
import com.example.demo.trigger.http.resp.DashboardResponse;
import java.util.List;

/**
 * 后台首页和辅助信息服务。
 */
public interface DashboardService {

    DashboardResponse dashboard();

    List<ChangeLog> changeLogs();
}
