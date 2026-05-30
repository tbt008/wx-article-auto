package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.repository.SystemSettingRepository;
import com.wechat.publisher.common.model.SystemAnnouncement;
import com.wechat.publisher.common.util.IdGenerator;
import com.wechat.publisher.common.util.JsonUtil;
import com.wechat.publisher.service.SystemAnnouncementService;
import com.wechat.publisher.trigger.http.resp.AnnouncementSettingsResponse;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * 系统公告服务实现，使用全局系统设置存储轻量公告配置。
 */
@Service
public class SystemAnnouncementServiceImpl implements SystemAnnouncementService {

    private static final String ANNOUNCEMENTS_KEY = "announcements";
    private static final String ANNOUNCEMENTS_ENABLED_KEY = "announcements_enabled";
    private static final Set<String> VALID_TYPES = Set.of("default", "ongoing", "success", "warning", "error");
    private static final int MAX_STORED = 100;
    private static final int MAX_VISIBLE = 20;

    private final SystemSettingRepository repository;

    public SystemAnnouncementServiceImpl(SystemSettingRepository repository) {
        this.repository = repository;
    }

    @Override
    public AnnouncementSettingsResponse settings() {
        boolean enabled = Boolean.parseBoolean(repository.findValue(ANNOUNCEMENTS_ENABLED_KEY).orElse("true"));
        List<SystemAnnouncement> announcements = parseAnnouncements(repository.findValue(ANNOUNCEMENTS_KEY).orElse("[]"));
        return new AnnouncementSettingsResponse(enabled, sortNewestFirst(announcements));
    }

    @Override
    public AnnouncementSettingsResponse visible() {
        AnnouncementSettingsResponse settings = settings();
        if (!settings.enabled()) {
            return new AnnouncementSettingsResponse(false, List.of());
        }
        return new AnnouncementSettingsResponse(true, settings.announcements().stream().limit(MAX_VISIBLE).toList());
    }

    @Override
    public AnnouncementSettingsResponse save(boolean enabled, List<SystemAnnouncement> announcements) {
        List<SystemAnnouncement> normalized = normalize(announcements == null ? List.of() : announcements);
        repository.saveValue(ANNOUNCEMENTS_ENABLED_KEY, Boolean.toString(enabled));
        repository.saveValue(ANNOUNCEMENTS_KEY, JsonUtil.toJsonList(normalized.stream().map(this::toMap).toList()));
        return new AnnouncementSettingsResponse(enabled, normalized);
    }

    private List<SystemAnnouncement> normalize(List<SystemAnnouncement> announcements) {
        if (announcements.size() > MAX_STORED) {
            throw new IllegalArgumentException("系统公告数量不能超过100个");
        }
        return sortNewestFirst(announcements.stream().map(this::normalizeOne).toList());
    }

    private SystemAnnouncement normalizeOne(SystemAnnouncement announcement) {
        if (announcement == null) {
            throw new IllegalArgumentException("公告不能为空");
        }
        String content = clean(announcement.content());
        if (content.isEmpty()) {
            throw new IllegalArgumentException("公告内容不能为空");
        }
        if (announcement.publishDate() == null) {
            throw new IllegalArgumentException("公告发布时间不能为空");
        }
        String type = clean(announcement.type()).isEmpty() ? "default" : clean(announcement.type());
        if (!VALID_TYPES.contains(type)) {
            throw new IllegalArgumentException("公告类型不合法：" + type);
        }
        String id = clean(announcement.id()).isEmpty() ? IdGenerator.next("ann") : clean(announcement.id());
        return new SystemAnnouncement(id, content, announcement.publishDate(), type, clean(announcement.extra()));
    }

    private List<SystemAnnouncement> sortNewestFirst(List<SystemAnnouncement> announcements) {
        return announcements.stream()
                .sorted(Comparator.comparing(SystemAnnouncement::publishDate).reversed())
                .toList();
    }

    private List<SystemAnnouncement> parseAnnouncements(String json) {
        return JsonUtil.toMapList(json).stream()
                .map(this::fromMap)
                .toList();
    }

    private SystemAnnouncement fromMap(Map<String, Object> value) {
        Object publishDate = value.get("publishDate");
        return new SystemAnnouncement(
                clean(asString(value.get("id"))),
                clean(asString(value.get("content"))),
                publishDate == null ? Instant.EPOCH : Instant.parse(asString(publishDate)),
                clean(asString(value.get("type"))).isEmpty() ? "default" : clean(asString(value.get("type"))),
                clean(asString(value.get("extra")))
        );
    }

    private Map<String, Object> toMap(SystemAnnouncement announcement) {
        return Map.of(
                "id", announcement.id(),
                "content", announcement.content(),
                "publishDate", announcement.publishDate().toString(),
                "type", announcement.type(),
                "extra", announcement.extra()
        );
    }

    private String asString(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
