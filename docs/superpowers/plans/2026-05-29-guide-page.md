# Guide Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a standalone Guide page to the WeChat theme editor frontend.

**Architecture:** This is a static frontend-only page wired into the existing hash route system. The page component lives in `src/App.tsx` alongside current page components, and styling is appended to `src/styles.css` using the existing admin UI tokens.

**Tech Stack:** React 19, TypeScript, Vite, lucide-react, CSS.

---

### Task 1: Wire Guide Route

**Files:**
- Modify: `wechat-theme-editor/src/App.tsx`

- [ ] Add `guide` to `AppRoute`.
- [ ] Add a `BookOpenText` lucide icon import.
- [ ] Add `{ route: "guide", hash: "#/guide", label: "使用说明" }` to `navItems`.
- [ ] Update `getAppRoute`, `getRouteTitle`, and `getRouteEyebrow` for `#/guide`.

### Task 2: Add Guide Page Component

**Files:**
- Modify: `wechat-theme-editor/src/App.tsx`

- [ ] Render `<GuidePage />` in the page content switch.
- [ ] Add a focused `GuidePage` component that defines static steps and flow chips.
- [ ] Include copy that explains theme-only mode, required WeChat account configuration for image/material/draft storage, and Agent workflow.

### Task 3: Style Guide Page

**Files:**
- Modify: `wechat-theme-editor/src/styles.css`

- [ ] Add `.guidePage`, `.guideHero`, `.guideSteps`, `.guideStep`, `.guideStepIndex`, `.guideFlow`, and related classes.
- [ ] Keep cards at 8px border radius and use existing CSS variables.
- [ ] Ensure content width, spacing, and typography match the screenshot direction and current app tone.

### Task 4: Verify

**Files:**
- Verify only

- [ ] Run `npm run build` in `wechat-theme-editor`.
- [ ] Start or reuse the Vite dev server and visually check `#/guide`.

