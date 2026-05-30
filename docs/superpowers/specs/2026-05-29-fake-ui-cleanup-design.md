# Fake UI Cleanup Design

## Goal

Remove or complete UI controls in `wechat-theme-editor` that look interactive but do not perform a useful action.

## Confirmed Policy

- Keep controls that already navigate, edit local state, call an API, copy content, upload files, or open a real modal.
- Remove decorative controls that imply unavailable product areas, such as notifications, help center, AI assistant, or report download.
- Do not invent backend contracts or placeholder pages.
- Keep the change scoped to `wechat-theme-editor` UI cleanup.

## Initial Targets

- Remove the top-bar system notification button.
- Remove the top-bar help center button.
- Remove the top-bar AI assistant button.
- Remove the dashboard report download icon button.
- Scan nearby button surfaces for controls with no useful handler and either wire them to existing behavior or remove them.

## Verification

- Run the frontend build with `npm run build`.
- Optionally open the app after the build and visually confirm the removed controls are gone while existing navigation remains intact.
