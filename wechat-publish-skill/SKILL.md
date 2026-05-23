---
name: wechat-draft-publisher
description: Publish AI-written Markdown articles to a WeChat Official Account draft box through the local/remote Java backend.
---

# WeChat Draft Publisher

Use this skill when the user asks the Agent to list website-stored articles or publish one of those articles to a WeChat Official Account draft box.

## Required Runtime

- Node.js 18+
- The Java backend from this workspace running and reachable, default `http://localhost:8080`
- At least one WeChat account and one layout template saved in the web app, or pass `accountId` / `templateId`

## Command

```bash
node publish-wechat-draft.mjs list
node publish-wechat-draft.mjs publish --article-id art_xxx
```

Optional flags:

- `--backend http://localhost:8080`
- `--backend http://localhost:8080`
- `--keyword "关键词"`
- `--account-id acc_xxx`
- `--template-id tpl_xxx`
- `--thumb-media-id media_xxx`

## Workflow

1. Run `list` to inspect articles stored in the website database.
2. Ask the user to confirm the target article if multiple candidates match.
3. Run `publish --article-id ...`.
3. Report the returned `media_id` and whether the backend used mock mode.

If the result says mock mode, configure AppID/AppSecret and `thumb_media_id` in the web app, then retry.
