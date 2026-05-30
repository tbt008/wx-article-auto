# System Announcements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a global system announcements module that administrators can maintain and all users can view.

**Architecture:** The backend stores announcement settings in the existing `system_setting` table and exposes a small service-backed API. The frontend adds a dedicated management/view page plus a topbar unread entry, keeping announcement UI out of the large editor workflow.

**Tech Stack:** Spring Boot, Java records/services/repositories, JdbcTemplate, JUnit 5, React, TypeScript, Vite, Ant Design, lucide-react.

---

## File Structure

- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/common/model/SystemAnnouncement.java`: announcement domain record and type normalization.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/adapter/repository/SystemSettingRepository.java`: setting key-value repository port.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/infrastructure/adapter/repository/JdbcSystemSettingRepository.java`: `system_setting` JdbcTemplate implementation.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/infrastructure/adapter/repository/InMemorySystemSettingRepository.java`: test/local in-memory implementation.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/service/SystemAnnouncementService.java`: announcement service contract.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/service/impl/SystemAnnouncementServiceImpl.java`: validation, sorting, persistence.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/req/SaveAnnouncementSettingsRequest.java`: save payload.
- Create `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/resp/AnnouncementSettingsResponse.java`: settings/view response.
- Modify `wechat-publisher-backend/src/main/java/com/wechat/publisher/config/DatabaseInitializer.java`: seed announcement setting defaults.
- Modify `wechat-publisher-backend/src/main/java/com/wechat/publisher/applicationcase/WechatPublishApplicationCase.java`: expose announcement use cases.
- Modify `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/controller/WechatPublishController.java`: add endpoints.
- Create `wechat-publisher-backend/src/test/java/com/wechat/publisher/service/impl/SystemAnnouncementServiceImplTest.java`: service behavior tests.
- Modify `wechat-theme-editor/src/api.ts`: add announcement types and API helpers.
- Create `wechat-theme-editor/src/pages/AnnouncementsPage.tsx`: management/view page.
- Modify `wechat-theme-editor/src/App.tsx`: add route, nav item, lazy page, topbar unread button.
- Modify `wechat-theme-editor/src/styles.css`: announcement page and topbar styles.

## Task 1: Backend Announcement Domain and Service Tests

**Files:**
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/common/model/SystemAnnouncement.java`
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/adapter/repository/SystemSettingRepository.java`
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/infrastructure/adapter/repository/InMemorySystemSettingRepository.java`
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/service/SystemAnnouncementService.java`
- Create: `wechat-publisher-backend/src/test/java/com/wechat/publisher/service/impl/SystemAnnouncementServiceImplTest.java`

- [ ] **Step 1: Write the failing service test**

Create `SystemAnnouncementServiceImplTest` with tests for:

```java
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
```

- [ ] **Step 2: Run the test to verify RED**

Run:

```bash
cd wechat-publisher-backend
./mvnw -Dtest=SystemAnnouncementServiceImplTest test
```

Expected: compilation fails because `SystemAnnouncementServiceImpl` and related classes do not exist.

- [ ] **Step 3: Add minimal domain, repository, and service contract**

Add:

```java
public record SystemAnnouncement(String id, String content, Instant publishDate, String type, String extra) {}
```

Add `SystemSettingRepository`:

```java
public interface SystemSettingRepository {
    Optional<String> findValue(String key);
    void saveValue(String key, String value);
}
```

Add `InMemorySystemSettingRepository` with a `ConcurrentHashMap<String, String>`.

Add `SystemAnnouncementService` with:

```java
AnnouncementSettingsResponse settings();
AnnouncementSettingsResponse visible();
AnnouncementSettingsResponse save(boolean enabled, List<SystemAnnouncement> announcements);
```

- [ ] **Step 4: Continue to Task 2 for implementation**

Do not force the test green in this task; Task 2 adds the concrete service and response DTO.

## Task 2: Backend Service Implementation

**Files:**
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/service/impl/SystemAnnouncementServiceImpl.java`
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/resp/AnnouncementSettingsResponse.java`

- [ ] **Step 1: Implement response DTO**

```java
public record AnnouncementSettingsResponse(boolean enabled, List<SystemAnnouncement> announcements) {}
```

- [ ] **Step 2: Implement `SystemAnnouncementServiceImpl`**

Implement constants:

```java
private static final String ANNOUNCEMENTS_KEY = "announcements";
private static final String ANNOUNCEMENTS_ENABLED_KEY = "announcements_enabled";
private static final Set<String> VALID_TYPES = Set.of("default", "ongoing", "success", "warning", "error");
private static final int MAX_STORED = 100;
private static final int MAX_VISIBLE = 20;
```

Implement behavior:

- `settings()` reads both keys, defaults enabled to `true`, parses JSON list using `JsonUtil`.
- `visible()` returns `settings()` with an empty list when disabled, otherwise latest 20.
- `save()` validates count/content/date/type, fills missing ids with `IdGenerator.nextId("ann")`, sorts newest first, saves JSON and enabled flag.

- [ ] **Step 3: Run the focused test to verify GREEN**

Run:

```bash
cd wechat-publisher-backend
./mvnw -Dtest=SystemAnnouncementServiceImplTest test
```

Expected: all tests pass.

## Task 3: Backend Persistence and HTTP Endpoints

**Files:**
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/infrastructure/adapter/repository/JdbcSystemSettingRepository.java`
- Create: `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/req/SaveAnnouncementSettingsRequest.java`
- Modify: `wechat-publisher-backend/src/main/java/com/wechat/publisher/config/DatabaseInitializer.java`
- Modify: `wechat-publisher-backend/src/main/java/com/wechat/publisher/applicationcase/WechatPublishApplicationCase.java`
- Modify: `wechat-publisher-backend/src/main/java/com/wechat/publisher/trigger/http/controller/WechatPublishController.java`

- [ ] **Step 1: Add Jdbc repository**

Use `SELECT setting_value FROM system_setting WHERE setting_key = ?` for reads and MySQL upsert for writes:

```sql
INSERT INTO system_setting (setting_key, setting_value)
VALUES (?, ?)
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
```

- [ ] **Step 2: Seed defaults**

In `seedDefaults()`, insert:

```sql
INSERT IGNORE INTO system_setting (setting_key, setting_value)
VALUES ('announcements', '[]')
```

and:

```sql
INSERT IGNORE INTO system_setting (setting_key, setting_value)
VALUES ('announcements_enabled', 'true')
```

- [ ] **Step 3: Add request DTO**

```java
public record SaveAnnouncementSettingsRequest(
        boolean enabled,
        List<SystemAnnouncement> announcements
) {}
```

- [ ] **Step 4: Wire application case**

Inject `SystemAnnouncementService` and add:

```java
public AnnouncementSettingsResponse announcementSettings() {
    return announcementService.settings();
}

public AnnouncementSettingsResponse visibleAnnouncements() {
    return announcementService.visible();
}

public AnnouncementSettingsResponse saveAnnouncementSettings(SaveAnnouncementSettingsRequest request) {
    return announcementService.save(request.enabled(), request.announcements());
}
```

- [ ] **Step 5: Add controller endpoints**

```java
@GetMapping("/announcements")
public ApiResponse<AnnouncementSettingsResponse> visibleAnnouncements() {
    return ApiResponse.ok(applicationCase.visibleAnnouncements());
}

@GetMapping("/announcements/settings")
public ApiResponse<AnnouncementSettingsResponse> announcementSettings() {
    return ApiResponse.ok(applicationCase.announcementSettings());
}

@PostMapping("/announcements/settings")
public ApiResponse<AnnouncementSettingsResponse> saveAnnouncementSettings(@RequestBody SaveAnnouncementSettingsRequest request) {
    return ApiResponse.ok(applicationCase.saveAnnouncementSettings(request));
}
```

- [ ] **Step 6: Run backend tests**

Run:

```bash
cd wechat-publisher-backend
./mvnw test
```

Expected: all backend tests pass.

## Task 4: Frontend API and Announcement Page

**Files:**
- Modify: `wechat-theme-editor/src/api.ts`
- Create: `wechat-theme-editor/src/pages/AnnouncementsPage.tsx`

- [ ] **Step 1: Add API types and helpers**

In `api.ts`, export:

```ts
export type AnnouncementType = 'default' | 'ongoing' | 'success' | 'warning' | 'error';

export type SystemAnnouncement = {
  id?: string;
  content: string;
  publishDate: string;
  type: AnnouncementType;
  extra?: string;
};

export type AnnouncementSettings = {
  enabled: boolean;
  announcements: SystemAnnouncement[];
};

export function getAnnouncements() {
  return apiGet<AnnouncementSettings>('/api/announcements');
}

export function getAnnouncementSettings() {
  return apiGet<AnnouncementSettings>('/api/announcements/settings');
}

export function saveAnnouncementSettings(payload: AnnouncementSettings) {
  return apiPost<AnnouncementSettings>('/api/announcements/settings', payload);
}
```

- [ ] **Step 2: Create page component**

`AnnouncementsPage.tsx` should:

- Load settings on mount.
- Render an Ant Design `Switch` for enabled state.
- Render cards or a table for announcements.
- Use `Modal`/inline form state for add/edit.
- Use `Popconfirm` for delete.
- Call `saveAnnouncementSettings` and refresh local state.
- Export `getAnnouncementReadKey()` and `getUnreadAnnouncementCount()` helpers so `App.tsx` can reuse them.

- [ ] **Step 3: Build frontend to verify types**

Run:

```bash
cd wechat-theme-editor
npm run build
```

Expected: TypeScript passes.

## Task 5: Frontend Route, Navigation, and Unread Entry

**Files:**
- Modify: `wechat-theme-editor/src/App.tsx`
- Modify: `wechat-theme-editor/src/styles.css`

- [ ] **Step 1: Add lazy page and route**

In `App.tsx`:

```ts
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage').then((module) => ({ default: module.AnnouncementsPage })));
type AppRoute = ... | 'announcements';
```

Add nav item with `Monitor` or `BookOpenText` icon:

```ts
{ route: 'announcements', hash: '#/announcements', label: '系统公告', icon: <BookOpenText size={18} /> }
```

Add `getAppRoute`, `getRouteTitle`, and `getRouteEyebrow` cases.

- [ ] **Step 2: Render page**

In `pageContent`:

```tsx
{appRoute === 'announcements' && <AnnouncementsPage />}
```

- [ ] **Step 3: Add topbar announcement button**

Fetch `/api/announcements` after auth/session load, compute unread count from local storage, and add a topbar icon button that navigates to `#/announcements`. Mark announcements as read when opening the route.

- [ ] **Step 4: Add styles**

Add CSS for:

- `.announcementTopButton`
- `.announcementBadge`
- `.announcementsPage`
- `.announcementToolbar`
- `.announcementCard`
- `.announcementTypeTag`
- Responsive announcement form layout

- [ ] **Step 5: Verify frontend**

Run:

```bash
cd wechat-theme-editor
npm run build
```

Expected: TypeScript and Vite build pass.

## Task 6: End-to-End Verification

**Files:**
- No new source files unless tests reveal a defect.

- [ ] **Step 1: Run backend verification**

```bash
cd wechat-publisher-backend
./mvnw test
```

Expected: all tests pass.

- [ ] **Step 2: Run frontend verification**

```bash
cd wechat-theme-editor
npm run build
```

Expected: build succeeds.

- [ ] **Step 3: Start local app**

Use existing project scripts. If no backend is already running, start Spring Boot in one terminal and Vite in another:

```bash
cd wechat-publisher-backend
./mvnw spring-boot:run
```

```bash
cd wechat-theme-editor
npm run dev -- --port 5173
```

- [ ] **Step 4: Browser check**

Open `http://127.0.0.1:5173/#/announcements` and verify:

- Empty state renders.
- Adding an announcement persists.
- Disabling announcements clears the viewer feed.
- Re-enabling announcements restores the list.
- Topbar unread count appears for unseen announcements and clears after opening the page.

- [ ] **Step 5: Final git status review**

Run:

```bash
git status --short
```

Expected: announcement-related files only, plus pre-existing unrelated workspace changes.
