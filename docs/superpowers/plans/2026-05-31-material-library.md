# Material Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a material library page that shows uploaded WeChat image materials and lets users delete local material records.

**Architecture:** Reuse the existing single-file route pattern in `wechat-theme-editor/src/App.tsx`, because the app currently centralizes routes, state, and page components there. The new page consumes existing `wechatImages`, `accounts`, `selectedAccountId`, `loadWechatImages`, and `deleteWechatImage` flows, so no backend changes are needed.

**Tech Stack:** React, TypeScript, Vite, existing CSS, lucide-react icons, existing fetch helpers.

---

### Task 1: Route And Navigation

**Files:**
- Modify: `wechat-theme-editor/src/App.tsx`

- [ ] Add `materials` to `AppRoute`.
- [ ] Add a left navigation item labeled `素材库` with the image icon.
- [ ] Map `#/materials` to the new route.
- [ ] Add route title and eyebrow labels.

### Task 2: Material Library Page

**Files:**
- Modify: `wechat-theme-editor/src/App.tsx`

- [ ] Render `MaterialsLibraryPage` for `appRoute === 'materials'`.
- [ ] Pass existing accounts, selected account, image materials, loading state, deleting id, refresh handler, navigation handler, probe handler, and delete handler.
- [ ] Implement search by filename, media_id, WeChat URL, and SHA-256.
- [ ] Implement usage filter for all/content/cover.
- [ ] Show summary metrics and empty states.
- [ ] Reuse `WechatImageCard` for each material.

### Task 3: Styles

**Files:**
- Modify: `wechat-theme-editor/src/styles.css`

- [ ] Add scoped styles for the material library page shell, toolbar, filters, metrics, and grid.
- [ ] Keep layout responsive and consistent with existing management/profile pages.

### Task 4: Verification

**Files:**
- Read: `wechat-theme-editor/package.json`

- [ ] Run the frontend build with `npm run build`.
- [ ] Start the Vite dev server.
- [ ] Open `#/materials` in the browser and verify the page renders.
