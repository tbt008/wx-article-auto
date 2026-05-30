# 微信公众号自动发布 Skills 使用说明

这个压缩包提供两种自动发布方式，按你的配置情况选择一种即可。

## 选择哪一个

| 场景 | 使用的 skill | 你需要填写 |
| --- | --- | --- |
| 平台已经配置好公众号 AppID/AppSecret | `wechat-auto-publisher` | `userId`，必要时填写文章路径 |
| 没有平台配置，想在本地直接调用微信接口 | `md-to-wechat` | `.env` 里的 AppID、AppSecret、主题等配置 |

推荐优先使用 `wechat-auto-publisher`。如果公众号信息已经在发布平台配置完成，自动发布时只需要传入你的 `userId`，不需要在 skill 里保存 AppID 或 AppSecret。

## 下载与安装

1. 下载并解压 `wechat-publishing-skills.zip`。
2. 将需要使用的 skill 文件夹复制到 Codex skills 目录：
   - macOS/Linux：`~/.codex/skills/`
   - Windows：`%USERPROFILE%\.codex\skills\`
3. 复制后目录应类似：

```text
~/.codex/skills/
├── wechat-auto-publisher/
│   ├── SKILL.md
│   ├── publish-wechat-draft.mjs
│   └── agents/openai.yaml
└── md-to-wechat/
    ├── SKILL.md
    ├── .env
    ├── .env.example
    ├── references/setup.md
    └── scripts/
```

4. 重新打开 Codex，或让 Codex 重新加载 skills。

## 方式一：平台已配置 AppID

使用 `wechat-auto-publisher`。

适合团队已经在发布平台里配置了公众号信息的情况。平台保存 AppID/AppSecret、默认模板、作者、封面等信息，skill 只负责把本地 Markdown 上传并触发发布。

常用命令示例：

```bash
node publish-wechat-draft.mjs setup-check --user-id 你的userId
node publish-wechat-draft.mjs auto-publish --user-id 你的userId --file /absolute/path/article.md
```

你也可以直接对 Codex 说：

```text
使用 wechat-auto-publisher，把 /absolute/path/article.md 发布到公众号草稿箱，userId 是 你的userId
```

如果平台账号已经登录过，skill 会优先读取本地缓存；如果你显式传入 `--user-id`，则不需要再次登录。

## 方式二：没有平台配置 AppID

使用 `md-to-wechat`。

适合没有使用发布平台、希望本地直连微信公众号接口的情况。请先进入 `md-to-wechat` 目录，把 `.env.example` 复制为 `.env`，再填写自己的配置：

```bash
ACCOUNT=你的渲染服务账号
THEME_ID=你的主题ID
WECHAT_APP_ID=你的微信公众号AppID
WECHAT_APP_SECRET=你的微信公众号AppSecret
AUTHOR_NAME=作者名
WECHAT_DEFAULT_COVER=默认封面图URL
```

详细配置步骤见：

```text
md-to-wechat/references/setup.md
```

配置完成后，对 Codex 说：

```text
使用 md-to-wechat，把 /absolute/path/article.md 推送到公众号草稿箱
```

## 安全说明

这两个 skill 都是明文开源的，你可以直接打开 `SKILL.md` 和脚本文件查看完整逻辑。发布流程会调用微信官方公众号接口，用于上传素材并创建草稿；涉及的发布平台或渲染服务也都在脚本和配置项里明示，没有隐藏调用。

如果使用 `wechat-auto-publisher`，公众号密钥由你配置的平台保存，skill 侧通常只需要 `userId`。如果使用 `md-to-wechat`，密钥只写在你本机的 `.env` 文件中，脚本会用它换取微信 access_token，请不要把 `.env` 上传到 GitHub、网盘或聊天窗口。

## 发布成功后

自动发布完成代表草稿已创建。建议进入微信公众号后台的草稿箱做最后检查，再手动群发或定时发布。
