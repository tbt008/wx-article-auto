---
name: wechat-auto-publisher
description: Automatically upload a local Markdown article to the WeChat publisher website, select the user's configured Official Account and default color/template, and publish it to the WeChat Official Account draft box. Use when the user says they wrote a local article and wants Codex to publish, auto publish, upload to the website, send to WeChat draft, or complete the whole article publishing flow.
metadata:
  short-description: Upload and publish local Markdown to WeChat draft
---

# WeChat Auto Publisher

Use this skill when a user has a local Markdown article and wants the agent to publish it through the WeChat publisher website.

## Service

- Web config UI: `http://124.223.52.8:8001/#/`
- Default API backend: `http://124.223.52.8:8080`
- Local session cache: `~/.codex/wechat-publisher.json`
- Script: `publish-wechat-draft.mjs` in this skill directory

## Required User Setup

Before the first automated publish, the user must have an account on the website and a configured WeChat Official Account.

If the platform administrator has already configured the WeChat Official Account AppID/AppSecret, the user only needs to provide `--user-id` or have a cached login session. Do not ask the user to put AppID/AppSecret into this skill in that case.

If the platform has not been configured yet:

1. Open `http://124.223.52.8:8001/#/`.
2. Register if needed, then log in.
3. Configure Official Account name, AppID, AppSecret, author, and cover/default `thumb_media_id` if available.
4. Save at least one color/template. If a default template exists, the skill uses it automatically.

If setup is incomplete, stop and tell the user exactly what is missing. Do not invent AppID/AppSecret or publish without an account/template.

This skill is source-visible: the user can inspect `SKILL.md` and `publish-wechat-draft.mjs`. It calls the configured publishing backend, which then uses the WeChat Official Account API to create drafts.

## Commands

Run from this skill directory:

```bash
node publish-wechat-draft.mjs register --username USER --password PASS --display-name NAME
node publish-wechat-draft.mjs login --username USER --password PASS
node publish-wechat-draft.mjs setup-check
node publish-wechat-draft.mjs setup-check --user-id USER_ID
node publish-wechat-draft.mjs auto-publish --file /absolute/path/article.md
node publish-wechat-draft.mjs auto-publish --user-id USER_ID --file /absolute/path/article.md
```

Useful options:

```bash
--backend http://host:port
--user-id 123
--account-id acc_xxx
--template-id tpl_xxx
--thumb-media-id media_xxx
--title "文章标题"
--digest "摘要"
--author "作者"
```

## Workflow

1. If there is no cached session, ask for the website username/password or tell the user to register/log in at the web UI first.
2. Run `login` or `register`; the response contains the user's unique `id`, cached as `userId`.
3. Run `setup-check`.
4. If `setup-check.ready` is false, direct the user to the web UI and list `missing`.
5. Run `auto-publish --file ...` for local Markdown. It uploads the article to `/api/articles`, selects the first account and default template for the user, then calls `/api/agent/articles/{id}/publish`.
6. Report the saved article id, selected account/template names, publish status, `recordId`, and `mediaId`.

For an article already stored on the website:

```bash
node publish-wechat-draft.mjs list --keyword "关键词"
node publish-wechat-draft.mjs publish --article-id art_xxx
```

Ask the user to choose when multiple matching articles are plausible.

## Behavior Notes

- The script derives the title from the first Markdown `# Heading`; otherwise it uses the filename.
- The script derives a short digest from the article text unless `--digest` is passed.
- The backend applies the selected template/color while publishing if no `--content-html` is passed.
- A successful publish means the backend returned a WeChat draft `mediaId`; the draft still needs any final manual review inside the WeChat Official Account platform if the user's process requires it.
