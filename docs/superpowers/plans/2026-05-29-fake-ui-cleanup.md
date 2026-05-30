# Fake UI Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove misleading UI controls in the theme editor that have no product behavior.

**Architecture:** Keep the existing single-file React structure for this narrow cleanup. Delete only JSX for unsupported controls and remove now-unused icon imports, leaving existing navigation and API-backed flows untouched.

**Tech Stack:** React 19, TypeScript, Vite, lucide-react.

---

### Task 1: Remove Unsupported Top-Bar Controls

**Files:**
- Modify: `/Users/admin/Desktop/wx-auto/wechat-theme-editor/src/App.tsx`

- [ ] **Step 1: Remove unused top-bar icon imports**

Edit the lucide-react import in `App.tsx` so `Bell`, `HelpCircle`, and `Sparkles` are no longer imported from `lucide-react`.

- [ ] **Step 2: Remove the unsupported top-bar buttons**

In the top-bar actions around the global search, delete the three buttons with these labels:

```tsx
<button className="topIconButton" type="button" aria-label="系统通知">
  <Bell size={17} />
  <span className="notificationDot" />
</button>
<button className="topIconButton" type="button" aria-label="帮助中心"><HelpCircle size={17} /></button>
<button className="aiOrbButton" type="button" aria-label="AI 助手"><Sparkles size={17} /></button>
```

- [ ] **Step 3: Verify no remaining references**

Run:

```bash
rg -n "Bell|HelpCircle|Sparkles|notificationDot|aiOrbButton|系统通知|帮助中心|AI 助手" /Users/admin/Desktop/wx-auto/wechat-theme-editor/src/App.tsx
```

Expected: no matches in `App.tsx`.

### Task 2: Remove Unsupported Dashboard Report Download

**Files:**
- Modify: `/Users/admin/Desktop/wx-auto/wechat-theme-editor/src/App.tsx`

- [ ] **Step 1: Delete the report download button**

In the dashboard insight panel, remove the icon-only button:

```tsx
<button type="button" aria-label="下载报告"><Save size={16} /></button>
```

Keep the adjacent `打开文章库` button.

- [ ] **Step 2: Verify no unsupported report action remains**

Run:

```bash
rg -n "下载报告" /Users/admin/Desktop/wx-auto/wechat-theme-editor/src/App.tsx
```

Expected: no matches.

### Task 3: Build Verification

**Files:**
- Verify: `/Users/admin/Desktop/wx-auto/wechat-theme-editor/package.json`

- [ ] **Step 1: Run the frontend build**

Run:

```bash
cd /Users/admin/Desktop/wx-auto/wechat-theme-editor && npm run build
```

Expected: TypeScript check and Vite build complete successfully.

- [ ] **Step 2: Review git diff**

Run:

```bash
git diff -- /Users/admin/Desktop/wx-auto/wechat-theme-editor/src/App.tsx /Users/admin/Desktop/wx-auto/docs/superpowers/specs/2026-05-29-fake-ui-cleanup-design.md /Users/admin/Desktop/wx-auto/docs/superpowers/plans/2026-05-29-fake-ui-cleanup.md
```

Expected: diff only removes unsupported UI and adds the two planning documents.
