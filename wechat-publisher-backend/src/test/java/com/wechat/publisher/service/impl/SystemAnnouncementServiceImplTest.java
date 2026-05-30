package com.wechat.publisher.service.impl;

import com.wechat.publisher.common.model.SystemAnnouncement;
import com.wechat.publisher.infrastructure.adapter.repository.InMemorySystemSettingRepository;
import com.wechat.publisher.trigger.http.resp.AnnouncementSettingsResponse;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SystemAnnouncementServiceImplTest {

    @Test
    void saveSortsAnnouncementsNewestFirstAndLimitsVisibleList() {
        InMemorySystemSettingRepository repository = new InMemorySystemSettingRepository();
        SystemAnnouncementServiceImpl service = new SystemAnnouncementServiceImpl(repository);
        List<SystemAnnouncement> announcements = IntStream.rangeClosed(1, 25)
                .mapToObj(index -> new SystemAnnouncement(
                        "ann_" + index,
                        "公告 " + index,
                        Instant.parse("2026-05-%02dT10:00:00Z".formatted(index)),
                        "default",
                        ""
                ))
                .toList();

        AnnouncementSettingsResponse saved = service.save(true, announcements);

        assertThat(saved.enabled()).isTrue();
        assertThat(saved.announcements()).hasSize(25);
        assertThat(saved.announcements().getFirst().content()).isEqualTo("公告 25");
        assertThat(service.visible().announcements()).hasSize(20);
        assertThat(service.visible().announcements().getFirst().content()).isEqualTo("公告 25");
    }

    @Test
    void disabledAnnouncementsReturnEmptyVisibleList() {
        InMemorySystemSettingRepository repository = new InMemorySystemSettingRepository();
        SystemAnnouncementServiceImpl service = new SystemAnnouncementServiceImpl(repository);
        service.save(false, List.of(new SystemAnnouncement(
                "ann_1",
                "维护通知",
                Instant.parse("2026-05-29T10:00:00Z"),
                "warning",
                "预计十分钟"
        )));

        AnnouncementSettingsResponse visible = service.visible();

        assertThat(visible.enabled()).isFalse();
        assertThat(visible.announcements()).isEmpty();
    }

    @Test
    void saveRejectsInvalidAnnouncementPayload() {
        InMemorySystemSettingRepository repository = new InMemorySystemSettingRepository();
        SystemAnnouncementServiceImpl service = new SystemAnnouncementServiceImpl(repository);

        assertThatThrownBy(() -> service.save(true, List.of(new SystemAnnouncement(
                "ann_1",
                "",
                Instant.parse("2026-05-29T10:00:00Z"),
                "default",
                ""
        )))).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("公告内容不能为空");

        assertThatThrownBy(() -> service.save(true, List.of(new SystemAnnouncement(
                "ann_2",
                "维护通知",
                Instant.parse("2026-05-29T10:00:00Z"),
                "info",
                ""
        )))).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("公告类型不合法");
    }
}
