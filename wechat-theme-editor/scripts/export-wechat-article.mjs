#!/usr/bin/env node
import axios from 'axios';
import * as cheerio from 'cheerio';
import { chromium } from 'playwright';
import TurndownService from 'turndown';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options.url && !options.htmlFile) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const result = await exportWechatArticle(options);
  console.log(JSON.stringify(result, null, 2));
}

async function exportWechatArticle(options) {
  const warnings = [];
  if (options.htmlFile) {
    return exportWechatHtmlFile(options);
  }

  const browser = await launchBrowser(options);
  try {
    const page = await browser.newPage({
      userAgent: USER_AGENT,
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(options.url, { waitUntil: 'domcontentloaded', timeout: options.timeoutMs });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
    await page.waitForSelector('#js_content', { timeout: 10000 }).catch(() => undefined);

    const article = await page.evaluate(() => {
      const text = (selector) => document.querySelector(selector)?.textContent?.trim() || '';
      const attr = (selector, name) => document.querySelector(selector)?.getAttribute(name) || '';
      const firstImage = document.querySelector('#js_content img')?.getAttribute('data-src')
        || document.querySelector('#js_content img')?.getAttribute('data-original')
        || document.querySelector('#js_content img')?.getAttribute('src')
        || '';
      return {
        title: text('#activity-name') || document.title?.replace('微信公众平台', '').trim() || 'untitled',
        author: text('#js_author_name'),
        accountName: text('#js_name'),
        publishTime: text('#publish_time'),
        cover: attr('meta[property="og:image"]', 'content') || attr('meta[name="twitter:image"]', 'content') || firstImage,
        contentHtml: document.querySelector('#js_content')?.innerHTML || '',
        pageText: document.body?.innerText || '',
      };
    });

    validateArticle(article);

    const safeTitle = sanitizeFileName(article.title || 'untitled');
    const outputDir = await uniqueDir(path.resolve(options.outDir, safeTitle));
    const assetsDir = path.join(outputDir, 'assets');
    if (options.downloadImages) {
      await fs.mkdir(assetsDir, { recursive: true });
    } else {
      await fs.mkdir(outputDir, { recursive: true });
    }

    const cleaned = await cleanAndLocalizeHtml({
      html: article.contentHtml,
      sourceUrl: options.url,
      assetsDir,
      downloadImages: options.downloadImages,
      warnings,
    });

    const markdown = htmlToMarkdown(cleaned.html);
    const finalMarkdown = buildMarkdown({
      article,
      sourceUrl: options.url,
      markdown,
    });

    const articlePath = path.join(outputDir, 'article.md');
    const htmlPath = path.join(outputDir, 'article.html');
    const metadataPath = path.join(outputDir, 'metadata.json');
    await fs.writeFile(articlePath, finalMarkdown, 'utf8');
    await fs.writeFile(htmlPath, buildHtmlDocument(article, cleaned.html), 'utf8');
    await fs.writeFile(metadataPath, JSON.stringify({ ...article, assets: cleaned.assets, warnings }, null, 2), 'utf8');

    return {
      success: true,
      title: article.title,
      account: article.accountName,
      author: article.author,
      cover: article.cover,
      articlePath,
      htmlPath,
      metadataPath,
      outputDir,
      assets: cleaned.assets,
      warnings,
    };
  } finally {
    await browser.close();
  }
}

async function exportWechatHtmlFile(options) {
  const sourceHtml = await fs.readFile(options.htmlFile, 'utf8');
  const $ = cheerio.load(sourceHtml, { decodeEntities: false });
  const article = {
    title: text($, '#activity-name') || $('title').text().replace('微信公众平台', '').trim() || 'untitled',
    author: text($, '#js_author_name'),
    accountName: text($, '#js_name'),
    publishTime: text($, '#publish_time'),
    cover: attr($, 'meta[property="og:image"]', 'content') || attr($, 'meta[name="twitter:image"]', 'content') || firstContentImage($),
    contentHtml: $('#js_content').html() || $('body').html() || '',
    pageText: $('body').text(),
  };
  validateArticle(article);

  const warnings = [];
  const safeTitle = sanitizeFileName(article.title || 'untitled');
  const outputDir = await uniqueDir(path.resolve(options.outDir, safeTitle));
  const assetsDir = path.join(outputDir, 'assets');
  if (options.downloadImages) {
    await fs.mkdir(assetsDir, { recursive: true });
  } else {
    await fs.mkdir(outputDir, { recursive: true });
  }
  const cleaned = await cleanAndLocalizeHtml({
    html: article.contentHtml,
    sourceUrl: options.url || `file://${options.htmlFile}`,
    assetsDir,
    downloadImages: options.downloadImages,
    warnings,
  });
  const markdown = htmlToMarkdown(cleaned.html);
  const articlePath = path.join(outputDir, 'article.md');
  const htmlPath = path.join(outputDir, 'article.html');
  const metadataPath = path.join(outputDir, 'metadata.json');
  await fs.writeFile(articlePath, buildMarkdown({
    article,
    sourceUrl: options.url || options.htmlFile,
    markdown,
  }), 'utf8');
  await fs.writeFile(htmlPath, buildHtmlDocument(article, cleaned.html), 'utf8');
  await fs.writeFile(metadataPath, JSON.stringify({ ...article, assets: cleaned.assets, warnings }, null, 2), 'utf8');
  return {
    success: true,
    title: article.title,
    account: article.accountName,
    author: article.author,
    cover: article.cover,
    articlePath,
    htmlPath,
    metadataPath,
    outputDir,
    assets: cleaned.assets,
    warnings,
  };
}

async function cleanAndLocalizeHtml({ html, sourceUrl, assetsDir, downloadImages, warnings }) {
  const $ = cheerio.load(html, { decodeEntities: false });
  $('script, style, iframe, svg, canvas, mpvoice, qqmusic, wx-open-launch-app').remove();
  $('[style*="display:none"], [style*="display: none"]').remove();

  let imageIndex = 1;
  const assets = [];
  const imageTasks = [];
  $('img').each((_, img) => {
    const $img = $(img);
    const realSrc = $img.attr('data-src') || $img.attr('data-original') || $img.attr('src');
    if (!realSrc || realSrc.startsWith('data:')) {
      return;
    }
    $img.attr('src', realSrc);
    assets.push(realSrc);
    $img.removeAttr('data-src data-original data-ratio data-w data-type');
    if (!downloadImages) {
      return;
    }

    const currentIndex = imageIndex++;
    imageTasks.push(downloadImage(realSrc, currentIndex, assetsDir, sourceUrl)
      .then((relativePath) => {
        $img.attr('src', relativePath);
        assets[assets.indexOf(realSrc)] = relativePath;
      })
      .catch((error) => {
        warnings.push(`图片下载失败，已保留远程链接：${realSrc} (${error.message})`);
      }));
  });
  await Promise.all(imageTasks);

  $('a').each((_, link) => {
    const $link = $(link);
    const href = $link.attr('href');
    if (href?.startsWith('//')) {
      $link.attr('href', `https:${href}`);
    }
  });

  const bodyHtml = $('body').length ? $('body').html() || '' : $.html();
  return { html: bodyHtml, assets };
}

async function downloadImage(url, index, assetsDir, referer) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 15000,
    headers: {
      Referer: referer || 'https://mp.weixin.qq.com/',
      'User-Agent': USER_AGENT,
    },
  });
  const ext = extensionFrom(response.headers['content-type'], url);
  const fileName = `image-${String(index).padStart(3, '0')}${ext}`;
  await fs.writeFile(path.join(assetsDir, fileName), response.data);
  return `assets/${fileName}`;
}

function htmlToMarkdown(html) {
  const turndown = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
  });
  turndown.addRule('wechatLineBreak', {
    filter: ['br'],
    replacement: () => '\n',
  });
  turndown.addRule('emptySpan', {
    filter: (node) => node.nodeName === 'SPAN' && !node.textContent?.trim(),
    replacement: () => '',
  });
  return turndown.turndown(html).replace(/\n{3,}/g, '\n\n').trim();
}

function buildMarkdown({ article, sourceUrl, markdown }) {
  const frontmatter = [
    '---',
    `title: "${yamlEscape(article.title)}"`,
    `author: "${yamlEscape(article.author)}"`,
    `account: "${yamlEscape(article.accountName)}"`,
    `published_at: "${yamlEscape(article.publishTime)}"`,
    `cover: "${yamlEscape(article.cover)}"`,
    `source_url: "${yamlEscape(sourceUrl)}"`,
    `exported_at: "${new Date().toISOString()}"`,
    '---',
    '',
  ];
  return `${frontmatter.join('\n')}${markdown}\n`;
}

function buildHtmlDocument(article, html) {
  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(article.title)}</title>`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '</head>',
    '<body>',
    `<article id="js_content">${html}</article>`,
    '</body>',
    '</html>',
  ].join('\n');
}

function validateArticle(article) {
  if (article.contentHtml?.trim()) {
    return;
  }
  const pageText = article.pageText || '';
  if (pageText.includes('请在微信客户端打开链接') || pageText.includes('验证') || pageText.includes('环境异常')) {
    throw new Error('公众号页面返回了验证/风控提示，无法导出。请稍后重试，或使用带登录态的本地浏览器方案。');
  }
  if (pageText.includes('该内容已被发布者删除') || pageText.includes('内容不存在')) {
    throw new Error('文章已删除或不存在，无法导出。');
  }
  throw new Error('未找到微信公众号正文节点 #js_content，无法导出。');
}

function parseArgs(args) {
  const options = {
    url: '',
    outDir: path.join(projectRoot, 'exports'),
    downloadImages: true,
    headed: false,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '',
    htmlFile: '',
    timeoutMs: 30000,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--out') {
      options.outDir = path.resolve(args[++index]);
    } else if (arg === '--html-file') {
      options.htmlFile = path.resolve(args[++index]);
    } else if (arg === '--no-images') {
      options.downloadImages = false;
    } else if (arg === '--headed') {
      options.headed = true;
    } else if (arg === '--executable-path') {
      options.executablePath = path.resolve(args[++index]);
    } else if (arg === '--timeout') {
      options.timeoutMs = Number(args[++index]) || options.timeoutMs;
    } else if (!arg.startsWith('--') && !options.url) {
      options.url = arg;
    }
  }
  return options;
}

async function launchBrowser(options) {
  const launchOptions = { headless: !options.headed };
  const executablePath = options.executablePath || await findSystemChrome();
  if (executablePath) {
    launchOptions.executablePath = executablePath;
  }
  try {
    return await chromium.launch(launchOptions);
  } catch (error) {
    if (String(error.message).includes('Executable doesn')) {
      throw new Error('未找到 Playwright Chromium。可运行 npx playwright install chromium，或安装 Google Chrome 后重试，也可用 --executable-path 指定浏览器。');
    }
    throw error;
  }
}

async function findSystemChrome() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const candidate of candidates) {
    if (await exists(candidate)) return candidate;
  }
  return '';
}

function printUsage() {
  console.log(`Usage:
  npm run export:wechat -- "https://mp.weixin.qq.com/s/xxxx"
  npm run export:wechat -- --html-file ./wechat-article.html

Options:
  --out <dir>      输出目录，默认 ./exports
  --html-file <file> 使用已保存的公众号 HTML 文件导出
  --no-images     不下载图片，Markdown 保留远程图片地址
  --headed        显示浏览器窗口，便于排查验证/风控页面
  --executable-path <path> 指定 Chrome/Chromium 可执行文件
  --timeout <ms>  页面加载超时时间，默认 30000
`);
}

function text($, selector) {
  return $(selector).first().text().trim();
}

function attr($, selector, name) {
  return $(selector).first().attr(name) || '';
}

function firstContentImage($) {
  const img = $('#js_content img').first();
  return img.attr('data-src') || img.attr('data-original') || img.attr('src') || '';
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function uniqueDir(baseDir) {
  let candidate = baseDir;
  let suffix = 1;
  while (await exists(candidate)) {
    suffix += 1;
    candidate = `${baseDir}-${suffix}`;
  }
  await fs.mkdir(candidate, { recursive: true });
  return candidate;
}

async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

function sanitizeFileName(value) {
  return (value || 'untitled')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'untitled';
}

function extensionFrom(contentType = '', url = '') {
  if (contentType.includes('png')) return '.png';
  if (contentType.includes('gif')) return '.gif';
  if (contentType.includes('webp')) return '.webp';
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return '.jpg';
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  return ['.png', '.gif', '.webp', '.jpg', '.jpeg'].includes(ext) ? ext : '.jpg';
}

function yamlEscape(value = '') {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

main().catch((error) => {
  console.error(JSON.stringify({
    success: false,
    message: error.message,
  }, null, 2));
  process.exitCode = 1;
});
