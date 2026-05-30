#!/usr/bin/env node

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const CONFIG_PATH = path.join(os.homedir(), '.codex', 'wechat-publisher.json');
const DEFAULT_BACKEND = 'http://124.223.52.8:8080';
const WEB_CONFIG_URL = 'http://124.223.52.8:8001/#/';

const command = process.argv[2];
const args = parseArgs(process.argv.slice(3));
const backend = cleanBaseUrl(args.backend ?? process.env.WECHAT_PUBLISHER_BACKEND ?? DEFAULT_BACKEND);

try {
  if (!command || command === '--help' || command === '-h' || command === 'help' || args.help || args.h) {
    printUsage();
    process.exit(command ? 0 : 1);
  }

  if (command === 'login') {
    await login(false);
  } else if (command === 'register') {
    await login(true);
  } else if (command === 'whoami') {
    printJson(await requireSession());
  } else if (command === 'setup-check') {
    printJson(await setupCheck());
  } else if (command === 'list') {
    printJson(await listArticles());
  } else if (command === 'upload') {
    printJson(await saveLocalArticle());
  } else if (command === 'publish') {
    printJson(await publishArticle());
  } else if (command === 'auto-publish') {
    printJson(await autoPublish());
  } else {
    throw new Error(`未知命令：${command}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

async function login(registerMode) {
  const username = requiredArg('username');
  const password = requiredArg('password');
  const displayName = args['display-name'] ?? username;
  const data = await apiPost(registerMode ? '/api/auth/register' : '/api/auth/login', {
    username,
    password,
    displayName,
  });
  await saveConfig({
    backend,
    token: data.token,
    userId: String(data.id),
    username: data.username,
    displayName: data.displayName,
    role: data.role,
    updatedAt: new Date().toISOString(),
  });
  printJson({ ...data, backend, configPath: CONFIG_PATH });
}

async function setupCheck() {
  const session = await requireSession();
  const userId = argOrSessionUserId(session);
  const [accounts, templates, dashboard] = await Promise.all([
    apiGet(`/api/accounts?userId=${encodeURIComponent(userId)}`),
    apiGet(`/api/templates?userId=${encodeURIComponent(userId)}`),
    apiGet(`/api/dashboard?userId=${encodeURIComponent(userId)}`),
  ]);

  const account = chooseById(accounts, args['account-id']) ?? accounts[0] ?? null;
  const template = chooseById(templates, args['template-id'])
    ?? templates.find((item) => item.defaultTemplate)
    ?? templates[0]
    ?? null;

  return {
    ready: Boolean(account && template),
    userId,
    backend,
    webConfigUrl: WEB_CONFIG_URL,
    account,
    template,
    accountCount: accounts.length,
    templateCount: templates.length,
    dashboard,
    missing: [
      account ? '' : '公众号账号配置',
      template ? '' : '公众号配色/排版模板',
    ].filter(Boolean),
  };
}

async function listArticles() {
  const session = await requireSession();
  const params = new URLSearchParams();
  params.set('userId', argOrSessionUserId(session));
  if (args.keyword) params.set('keyword', args.keyword);
  return apiGet(`/api/agent/articles?${params.toString()}`);
}

async function saveLocalArticle() {
  const session = await requireSession();
  const articlePath = requiredArg('file');
  const markdown = await fs.readFile(articlePath, 'utf8');
  const metadata = parseMarkdownMetadata(markdown);
  const setup = await setupCheck();
  if (!setup.ready) {
    throw new Error(`发布配置未完成：缺少 ${setup.missing.join('、')}。请先登录 ${WEB_CONFIG_URL} 配置 AppID/AppSecret 和默认配色。`);
  }
  const title = args.title ?? metadata.title ?? inferTitle(markdown, articlePath);
  const digest = args.digest ?? metadata.digest ?? inferDigest(markdown);
  const cover = args.cover ?? args['thumb-media-id'] ?? metadata.cover ?? '';
  const article = await apiPost('/api/articles', {
    id: args['article-id'] ?? '',
    userId: argOrSessionUserId(session),
    title,
    digest,
    markdown,
    cover,
    status: args.status ?? 'DRAFT',
    author: args.author ?? metadata.author ?? setup.account?.author ?? '',
    templateId: args['template-id'] ?? setup.template?.id ?? '',
    accountId: args['account-id'] ?? setup.account?.id ?? '',
    sourceUrl: args['source-url'] ?? '',
    styleTemplateId: args['style-template-id'] ?? '',
  });
  return { article, selectedAccount: setup.account, selectedTemplate: setup.template };
}

async function publishArticle() {
  const session = await requireSession();
  const articleId = requiredArg('article-id');
  const setup = await setupCheck();
  if (!setup.ready) {
    throw new Error(`发布配置未完成：缺少 ${setup.missing.join('、')}。请先登录 ${WEB_CONFIG_URL} 配置 AppID/AppSecret 和默认配色。`);
  }
  return apiPost(`/api/agent/articles/${encodeURIComponent(articleId)}/publish`, {
    userId: argOrSessionUserId(session),
    accountId: args['account-id'] ?? setup.account?.id ?? '',
    templateId: args['template-id'] ?? setup.template?.id ?? '',
    thumbMediaId: args['thumb-media-id'] ?? '',
    contentHtml: args['content-html'] ?? '',
  });
}

async function autoPublish() {
  const uploaded = await saveLocalArticle();
  const contentHtml = args['content-html'] ?? renderWechatHtml(uploaded.article.markdown, uploaded.selectedTemplate);
  const result = await apiPost(`/api/agent/articles/${encodeURIComponent(uploaded.article.id)}/publish`, {
    userId: String(uploaded.article.userId),
    accountId: args['account-id'] ?? uploaded.selectedAccount?.id ?? '',
    templateId: args['template-id'] ?? uploaded.selectedTemplate?.id ?? '',
    thumbMediaId: args['thumb-media-id'] ?? '',
    contentHtml,
  });
  return {
    article: uploaded.article,
    selectedAccount: uploaded.selectedAccount,
    selectedTemplate: uploaded.selectedTemplate,
    publish: result,
  };
}

async function requireSession() {
  if (args['user-id']) {
    return {
      backend,
      userId: String(args['user-id']),
      username: '',
      displayName: '',
      role: '',
      updatedAt: new Date().toISOString(),
    };
  }
  const config = await readConfig();
  if (!config.userId) {
    throw new Error(`未找到登录信息。请先运行 login 或 register；如果还没注册，请打开 ${WEB_CONFIG_URL} 完成注册和公众号配置。`);
  }
  return config;
}

async function readConfig() {
  try {
    const text = await fs.readFile(CONFIG_PATH, 'utf8');
    const config = JSON.parse(text);
    return { ...config, backend: cleanBaseUrl(args.backend ?? config.backend ?? backend) };
  } catch (error) {
    if (error && error.code === 'ENOENT') return {};
    throw error;
  }
}

async function saveConfig(config) {
  await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
  await fs.writeFile(CONFIG_PATH, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
}

async function apiGet(apiPath) {
  return readApi(await fetch(`${backend}${apiPath}`));
}

async function apiPost(apiPath, body) {
  return readApi(await fetch(`${backend}${apiPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

async function readApi(response) {
  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`接口返回不是 JSON：${response.status} ${text.slice(0, 120)}`);
  }
  if (!response.ok) {
    throw new Error(payload?.message || payload?.msg || `接口请求失败：${response.status}`);
  }
  if (payload && typeof payload === 'object' && 'success' in payload) {
    if (!payload.success) throw new Error(payload.message || payload.msg || '接口返回失败');
    return payload.data;
  }
  return payload;
}

function parseArgs(values) {
  const result = {};
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (!value.startsWith('--')) continue;
    const key = value.slice(2);
    const next = values[index + 1];
    if (!next || next.startsWith('--')) {
      result[key] = true;
      continue;
    }
    result[key] = next;
    index += 1;
  }
  return result;
}

function requiredArg(name) {
  const value = args[name];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`缺少参数 --${name}`);
  }
  return value;
}

function argOrSessionUserId(session) {
  return String(args['user-id'] ?? session.userId);
}

function chooseById(items, id) {
  if (!id) return null;
  return items.find((item) => item.id === id) ?? null;
}

function inferTitle(markdown, articlePath) {
  const heading = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (heading) return heading;
  return path.basename(articlePath, path.extname(articlePath));
}

function parseMarkdownMetadata(markdown) {
  const metadata = {};
  const frontMatter = markdown.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
  if (frontMatter) {
    for (const line of frontMatter[1].split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
      if (!match) continue;
      assignMetadata(metadata, match[1], trimMetaValue(match[2]));
    }
  }

  for (const line of markdown.split(/\r?\n/).slice(0, 30)) {
    const match = line.match(/^(标题|title|作者|author|摘要|digest|封面|cover|thumbMediaId|thumb_media_id)\s*[：:]\s*(.+)$/i);
    if (!match) continue;
    assignMetadata(metadata, match[1], trimMetaValue(match[2]));
  }

  return metadata;
}

function assignMetadata(metadata, key, value) {
  if (!value) return;
  const normalized = key.toLowerCase().replace(/[_-]/g, '');
  if (key === '标题' || normalized === 'title') metadata.title = value;
  if (key === '作者' || normalized === 'author') metadata.author = value;
  if (key === '摘要' || normalized === 'digest') metadata.digest = value;
  if (key === '封面' || normalized === 'cover' || normalized === 'thumbmediaid') metadata.cover = value;
}

function trimMetaValue(value) {
  return String(value).trim().replace(/^['"]|['"]$/g, '');
}

function inferDigest(markdown) {
  return markdown
    .replace(/^---\s*\n[\s\S]*?\n---\s*/m, '')
    .replace(/^#+\s+/gm, '')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[[^\]]*]\([^)]*\)/g, '')
    .replace(/[`*_>#-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function renderWechatHtml(markdown, template) {
  const source = stripFrontMatter(markdown || '');
  const parsed = renderMarkdown(source);
  const options = getCopyOptions(template);
  return inlineWechatStyles(decorateHtml(parsed), options);
}

function stripFrontMatter(source) {
  return source.replace(/^---\s*\n[\s\S]*?\n---\s*/m, '');
}

function getCopyOptions(template) {
  const settings = template?.settings || {};
  if (settings.copyOptions && typeof settings.copyOptions === 'object') {
    return {
      ...fallbackCopyOptions(template),
      ...settings.copyOptions,
      elements: {
        ...fallbackCopyOptions(template).elements,
        ...(settings.copyOptions.elements || {}),
      },
    };
  }
  return fallbackCopyOptions(template);
}

function fallbackCopyOptions(template) {
  const theme = template?.theme || {};
  const color = theme.color || theme.primary || '#f47b20';
  const soft = theme.soft || '#fff7ef';
  return {
    color,
    soft,
    fontSize: 15,
    lineHeight: 1.87,
    textColor: theme.text || '#303847',
    background: theme.background || '#ffffff',
    padding: 16,
    radius: 0,
    elements: {
      body: { fontSize: 15, textColor: theme.text || '#303847', backgroundColor: '#ffffff', radius: 0, align: 'left' },
      h1: { fontSize: 24, textColor: '#ffffff', backgroundColor: color, radius: 12, align: 'center' },
      h2: { fontSize: 20, textColor: color, backgroundColor: soft, radius: 12, align: 'left' },
      h3: { fontSize: 16, textColor: color, backgroundColor: soft, radius: 10, align: 'left' },
      quote: { textColor: '#4b5565', backgroundColor: soft, radius: 12 },
      link: { textColor: color, backgroundColor: color, fontSize: 14, marker: 'underline' },
      image: { backgroundColor: soft, radius: 8, align: 'center' },
      code: { backgroundColor: '#151b22', textColor: '#fa8c16', radius: 12 },
      ul: { backgroundColor: soft, textColor: '#303847', radius: 12 },
      ol: { backgroundColor: soft, textColor: '#303847', radius: 12 },
      table: { backgroundColor: soft, textColor: '#303847', radius: 12 },
    },
  };
}

function decorateHtml(html) {
  return html
    .replace(/<h1>([\s\S]*?)<\/h1>/g, '<h1><span>$1</span></h1>')
    .replace(/<h2>([\s\S]*?)<\/h2>/g, '<h2><span>$1</span></h2>')
    .replace(/<h3>([\s\S]*?)<\/h3>/g, '<h3><span>$1</span></h3>');
}

function renderMarkdown(source) {
  const lines = source.split(/\r?\n/);
  const html = [];
  let paragraph = [];
  let listType = '';
  let codeLines = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    html.push(`<p>${renderInline(paragraph.join('<br>'))}</p>`);
    paragraph = [];
  };
  const closeList = () => {
    if (!listType) return;
    html.push(`</${listType}>`);
    listType = '';
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (codeLines) {
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = null;
      } else {
        flushParagraph();
        closeList();
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();
      html.push(`<h${heading[1].length}>${renderInline(heading[2])}</h${heading[1].length}>`);
      continue;
    }
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = unordered ? 'ul' : 'ol';
      if (listType && listType !== nextType) closeList();
      if (!listType) {
        listType = nextType;
        html.push(`<${listType}>`);
      }
      html.push(`<li>${renderInline((unordered || ordered)[1])}</li>`);
      continue;
    }
    const quote = line.match(/^>\s?(.+)$/);
    if (quote) {
      flushParagraph();
      closeList();
      html.push(`<blockquote>${renderInline(quote[1])}</blockquote>`);
      continue;
    }
    paragraph.push(line.trim());
  }

  flushParagraph();
  closeList();
  if (codeLines) html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  return html.join('\n');
}

function renderInline(value) {
  return escapeHtml(value)
    .replace(/!\[([^\]]*)]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineWechatStyles(html, options) {
  const body = options.elements.body || {};
  const h1 = options.elements.h1 || {};
  const h2 = options.elements.h2 || {};
  const h3 = options.elements.h3 || {};
  const quote = options.elements.quote || {};
  const link = options.elements.link || {};
  const image = options.elements.image || {};
  const code = options.elements.code || {};
  let content = html
    .replace(/<h1><span>([\s\S]*?)<\/span><\/h1>/g, (_, text) => titleBlock(text, h1, options.color))
    .replace(/<h2><span>([\s\S]*?)<\/span><\/h2>/g, (_, text) => subTitleBlock(text, h2, options.color, options.soft))
    .replace(/<h3><span>([\s\S]*?)<\/span><\/h3>/g, (_, text) => smallTitleBlock(text, h3, options.color, options.soft))
    .replace(/<p>/g, `<p style="${style({
      margin: '18px 0',
      color: body.textColor || options.textColor,
      'font-size': `${body.fontSize || options.fontSize}px`,
      'line-height': String(options.lineHeight),
      'text-align': body.align || 'left',
      'word-break': 'break-word',
    })}">`)
    .replace(/<strong>/g, `<strong style="${style({ color: options.color, 'font-weight': 700 })}">`)
    .replace(/<blockquote>/g, `<blockquote style="${style({
      margin: '20px 0',
      padding: '14px 16px',
      color: quote.textColor || '#4b5565',
      background: quote.backgroundColor || options.soft,
      'border-left': `4px solid ${options.color}`,
      'border-radius': `${quote.radius || 10}px`,
    })}">`)
    .replace(/<a /g, `<a style="${style({
      color: link.textColor || options.color,
      'font-size': `${link.fontSize || 14}px`,
      'text-decoration': link.marker === 'none' ? 'none' : 'underline',
      'text-decoration-color': link.backgroundColor || options.color,
      'text-underline-offset': '5px',
      'word-break': 'break-word',
    })}" `)
    .replace(/<ul>/g, `<ul style="${style({ margin: '16px 0', padding: '12px 18px 12px 30px', background: options.elements.ul?.backgroundColor || options.soft, 'border-radius': `${options.elements.ul?.radius || 10}px` })}">`)
    .replace(/<ol>/g, `<ol style="${style({ margin: '16px 0', padding: '12px 18px 12px 30px', background: options.elements.ol?.backgroundColor || options.soft, 'border-radius': `${options.elements.ol?.radius || 10}px` })}">`)
    .replace(/<li>/g, '<li style="margin:8px 0;color:inherit;font-size:inherit;line-height:inherit;">')
    .replace(/<pre>/g, `<pre style="${style({
      margin: '20px 0',
      padding: '18px',
      color: code.textColor || '#cbd5e1',
      background: code.backgroundColor || '#151b22',
      'border-radius': `${code.radius || 12}px`,
      'white-space': 'pre-wrap',
      'font-size': '13px',
      'line-height': '1.7',
    })}">`)
    .replace(/<code>/g, `<code style="${style({ color: options.color, background: options.soft, padding: '2px 7px', 'border-radius': '4px' })}">`)
    .replace(/<img /g, `<img style="${style({
      'max-width': '100%',
      display: 'block',
      margin: image.align === 'left' ? '22px 0' : image.align === 'right' ? '22px 0 22px auto' : '22px auto',
      'border-radius': `${image.radius || 8}px`,
    })}" `);

  return `<section style="${style({
    margin: '0',
    padding: `${options.padding}px`,
    'border-radius': `${options.radius}px`,
    background: options.background,
    color: options.textColor,
    'font-size': `${options.fontSize}px`,
    'line-height': String(options.lineHeight),
  })}">${content}</section>`;
}

function titleBlock(text, config, color) {
  return `<section style="${style({
    margin: '0 0 24px',
    padding: '14px 18px',
    color: config.textColor || '#ffffff',
    background: config.backgroundColor || color,
    'border-radius': `${config.radius || 12}px`,
    'font-size': `${config.fontSize || 24}px`,
    'font-weight': 800,
    'line-height': '1.35',
    'text-align': config.align || 'center',
  })}">${text}</section>`;
}

function subTitleBlock(text, config, color, soft) {
  return `<section style="${style({
    margin: '28px 0 16px',
    padding: '13px 16px',
    color: config.textColor || color,
    background: config.backgroundColor || soft,
    'border-left': `5px solid ${color}`,
    'border-radius': `${config.radius || 12}px`,
    'font-size': `${config.fontSize || 20}px`,
    'font-weight': 800,
    'line-height': '1.45',
  })}">${text}</section>`;
}

function smallTitleBlock(text, config, color, soft) {
  return `<section style="${style({
    margin: '22px 0 12px',
    padding: '11px 14px',
    color: config.textColor || color,
    background: config.backgroundColor || soft,
    'border-radius': `${config.radius || 10}px`,
    'font-size': `${config.fontSize || 16}px`,
    'font-weight': 800,
    'line-height': '1.5',
  })}">${text}</section>`;
}

function style(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}:${String(value)}`)
    .join(';');
}

function cleanBaseUrl(value) {
  return String(value).replace(/\/+$/, '');
}

function printJson(value) {
  console.log(JSON.stringify(value, null, 2));
}

function printUsage() {
  console.log(`Usage:
  node publish-wechat-draft.mjs register --username USER --password PASS [--display-name NAME]
  node publish-wechat-draft.mjs login --username USER --password PASS
  node publish-wechat-draft.mjs setup-check
  node publish-wechat-draft.mjs upload --file ./article.md [--title TITLE]
  node publish-wechat-draft.mjs publish --article-id art_xxx
  node publish-wechat-draft.mjs auto-publish --file ./article.md [--title TITLE]

Options:
  --backend URL          Default: ${DEFAULT_BACKEND}
  --user-id ID           Override cached user id
  --account-id ID        Override selected WeChat account
  --template-id ID       Override selected theme/template
  --thumb-media-id ID    Override cover media_id
  --cover URL_OR_ID      Save article cover URL or thumb_media_id
  --digest TEXT          Article digest
  --author TEXT          Article author
  --keyword TEXT         Filter list command

Web setup:
  ${WEB_CONFIG_URL}`);
}
