package com.wechat.publisher.common.model;

import java.time.Instant;

/**
 * 系统公告领域对象，表示所有用户共享的一条后台公告。
 *
 * @param id          公告稳定标识，用于前端已读状态追踪
 * @param content     公告正文
 * @param publishDate 发布时间，决定展示排序
 * @param type        公告类型，影响前端标签样式
 * @param extra       可选补充说明
 */
public record SystemAnnouncement(
        String id,
        String content,
        Instant publishDate,
        String type,
        String extra
) {
}
