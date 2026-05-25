import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowLeft,
  Bold,
  Braces,
  Code2,
  Copy,
  Heading1,
  Heading2,
  Heading3,
  HelpCircle,
  Image,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Maximize2,
  Minus,
  Palette,
  Quote,
  Save,
  Strikethrough,
  Table2,
  Underline,
  KeyRound,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { marked } from 'marked';
import { apiDelete, apiGet, apiPost } from '../api';

type StyleLearningResult = {
  title: string;
  markdown: string;
  html: string;
  styleProfile: Record<string, unknown>;
  assets: string[];
  warnings: string[];
};

type Article = {
  title: string;
};

type ArticleTemplate = {
  id: string;
  userId?: number;
  name: string;
  description?: string;
  theme: Record<string, unknown>;
  settings: Record<string, unknown>;
  defaultTemplate: boolean;
};

type StyleLearningRecord = {
  id: string;
  userId: string;
  title: string;
  sourceUrl: string;
  markdown: string;
  html: string;
  styleProfile: Record<string, unknown>;
  assets: string[];
  createdAt: string;
};

type StyleLearningKey = {
  userId: string;
  apiKey: string;
};

type LoginUser = {
  id?: number;
  username: string;
};

type ThemeChoice = 'none' | 'learned' | string;
type MarkdownTool = 'bold' | 'italic' | 'underline' | 'strike' | 'hr' | 'h1' | 'h2' | 'h3' | 'link' | 'quote' | 'inlineCode' | 'codeBlock' | 'braces' | 'image' | 'table' | 'ul' | 'ol' | 'task' | 'help';

type ElementKey = 'body' | 'h1' | 'h2' | 'h3' | 'code' | 'ul' | 'ol' | 'quote' | 'table' | 'image' | 'chart' | 'link';

type ElementSettings = {
  style: number;
  advanced: boolean;
  fontSize: number;
  textColor: string;
  backgroundColor: string;
  radius: number;
  align: 'left' | 'center' | 'right';
  marker: string;
};

type SavedStyleSettings = {
  elements?: Record<ElementKey, ElementSettings>;
  lineGap?: number;
  background?: 'white' | 'warm' | 'pink' | 'border';
  contentPadding?: number;
  radius?: number;
  codeHighlight?: boolean;
};

const sampleMarkdown = `# 公众号样式学习稿

粘贴一篇微信公众号链接，系统会抓取文章内容并提取标题、正文、图片和基础样式线索。

## 在线编辑

解析完成后，你可以在这里继续改正文，右侧会实时预览wechat-theme-editor效果。

> 如果链接受限，系统会保留来源并生成可编辑兜底稿。
`;

const backgroundMap = {
  white: '#ffffff',
  warm: '#fffdf7',
  pink: '#fff5f5',
  border: '#f8fafc',
};

const baseElementSettings: Record<ElementKey, ElementSettings> = {
  body: { style: 0, advanced: false, fontSize: 15, textColor: '#303847', backgroundColor: '#ffffff', radius: 0, align: 'left', marker: 'default' },
  h1: { style: 3, advanced: false, fontSize: 24, textColor: '#ffffff', backgroundColor: '#d96b4a', radius: 10, align: 'center', marker: 'default' },
  h2: { style: 2, advanced: false, fontSize: 20, textColor: '#d96b4a', backgroundColor: '#fff6f0', radius: 10, align: 'left', marker: 'default' },
  h3: { style: 2, advanced: false, fontSize: 16, textColor: '#d96b4a', backgroundColor: '#fff6f0', radius: 10, align: 'left', marker: 'default' },
  code: { style: 0, advanced: false, fontSize: 13, textColor: '#fa8c16', backgroundColor: '#151b22', radius: 12, align: 'left', marker: 'mac' },
  ul: { style: 0, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff6f0', radius: 10, align: 'left', marker: 'default' },
  ol: { style: 0, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff6f0', radius: 10, align: 'left', marker: 'default' },
  quote: { style: 0, advanced: false, fontSize: 14, textColor: '#4b5565', backgroundColor: '#fff6f0', radius: 10, align: 'left', marker: 'default' },
  table: { style: 0, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff6f0', radius: 8, align: 'center', marker: 'default' },
  image: { style: 0, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff6f0', radius: 8, align: 'center', marker: 'default' },
  chart: { style: 0, advanced: false, fontSize: 14, textColor: '#d96b4a', backgroundColor: '#fff6f0', radius: 10, align: 'center', marker: 'default' },
  link: { style: 0, advanced: false, fontSize: 14, textColor: '#d96b4a', backgroundColor: '#d96b4a', radius: 0, align: 'left', marker: 'underline' },
};

export function StyleLearningPage() {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('公众号样式学习稿');
  const [markdown, setMarkdown] = useState(sampleMarkdown);
  const [sourceHtml, setSourceHtml] = useState('');
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [assets, setAssets] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [templates, setTemplates] = useState<ArticleTemplate[]>([]);
  const [records, setRecords] = useState<StyleLearningRecord[]>([]);
  const [apiKey, setApiKey] = useState('');
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('none');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [message, setMessage] = useState('');
  const [leftWidth, setLeftWidth] = useState(300);
  const [middleWidth, setMiddleWidth] = useState(0);
  const gridRef = useRef<HTMLElement>(null);
  const markdownEditorRef = useRef<HTMLTextAreaElement>(null);
  const copySourceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const incomingUrl = params.get('url');
    if (incomingUrl) {
      setUrl(incomingUrl);
      void parseUrl(incomingUrl);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
    void loadRecords();
    void loadApiKey();
  }, []);

  const previewHtml = useMemo(() => marked.parse(markdown) as string, [markdown]);
  const primary = typeof profile.primary === 'string' ? profile.primary : '#d86b47';
  const soft = typeof profile.soft === 'string' ? profile.soft : '#fff6ef';
  const cover = typeof profile.cover === 'string' ? profile.cover : assets[0] || '';
  const selectedTemplate = templates.find((template) => template.id === themeChoice);
  const rawArticleHtml = useMemo(() => extractRawArticleHtml(sourceHtml, profile), [profile, sourceHtml]);
  const displayHtml = (themeChoice === 'none' || themeChoice === 'learned') && rawArticleHtml ? rawArticleHtml : previewHtml;
  const themePreview = useMemo(() => buildThemePreview(displayHtml, themeChoice === 'learned' ? buildLearnedTemplate(title, profile, primary, soft) : selectedTemplate), [displayHtml, profile, primary, selectedTemplate, soft, themeChoice, title]);

  useEffect(() => {
    function syncDefaultWidths() {
      const gridWidth = gridRef.current?.getBoundingClientRect().width || window.innerWidth;
      setLeftWidth((current) => clamp(current, 220, Math.max(220, gridWidth * 0.34)));
      setMiddleWidth((current) => {
        if (current > 0) {
          return clamp(current, 320, Math.max(320, gridWidth - leftWidth - 320 - 20));
        }
        return clamp(Math.round(gridWidth * 0.43), 320, Math.max(320, gridWidth - leftWidth - 320 - 20));
      });
    }

    syncDefaultWidths();
    window.addEventListener('resize', syncDefaultWidths);
    return () => window.removeEventListener('resize', syncDefaultWidths);
  }, [leftWidth]);

  async function parseUrl(target = url) {
    if (!target.trim()) {
      setMessage('请先粘贴微信公众号文章链接');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const result = await apiPost<StyleLearningResult>('/api/style-learning/parse-url', { url: target });
      const nextMarkdown = stripFrontMatter(result.markdown || sampleMarkdown);
      setTitle(result.title || '公众号样式学习稿');
      setMarkdown(nextMarkdown);
      setSourceHtml(result.html || '');
      setProfile(result.styleProfile || {});
      setAssets(result.assets || []);
      setWarnings(result.warnings || []);
      setThemeChoice('learned');
      setMessage('样式学习完成');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '解析失败');
    } finally {
      setLoading(false);
    }
  }

  async function loadTemplates() {
    try {
      setTemplates(await apiGet<ArticleTemplate[]>(templateListPath()));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '主题加载失败');
    }
  }

  async function loadRecords() {
    try {
      setRecords(await apiGet<StyleLearningRecord[]>(`/api/style-learning/records?userId=${encodeURIComponent(currentUserId())}`));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '学习列表加载失败');
    }
  }

  async function loadApiKey() {
    try {
      const value = await apiGet<StyleLearningKey>(`/api/style-learning/api-key?userId=${encodeURIComponent(currentUserId())}`);
      setApiKey(value.apiKey);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '密钥加载失败');
    }
  }

  function applyRecord(record: StyleLearningRecord) {
    setUrl(record.sourceUrl || '');
    setTitle(record.title || '公众号样式学习稿');
    setMarkdown(stripFrontMatter(record.markdown || sampleMarkdown));
    setSourceHtml(record.html || '');
    setProfile(record.styleProfile || {});
    setAssets(record.assets || []);
    setWarnings([]);
    setThemeChoice('learned');
    setMessage(`已加载学习记录：${record.title}`);
  }

  async function removeRecord(record: StyleLearningRecord) {
    if (!window.confirm(`确定删除学习记录“${record.title}”吗？`)) return;
    setActionLoading(record.id);
    setMessage('');
    try {
      await apiDelete(`/api/style-learning/records/${record.id}?userId=${encodeURIComponent(currentUserId())}`);
      setRecords((prev) => prev.filter((item) => item.id !== record.id));
      setMessage('学习记录已删除');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '删除学习记录失败');
    } finally {
      setActionLoading('');
    }
  }

  async function copyApiKey() {
    try {
      await navigator.clipboard.writeText(apiKey);
      setMessage('已复制插件密钥');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '复制密钥失败');
    }
  }

  async function copyHtml() {
    setActionLoading('copy');
    setMessage('');
    try {
      await copyRichHtml(themePreview.html, copySourceRef.current);
      setMessage('已复制公众号富文本');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '复制失败');
    } finally {
      setActionLoading('');
    }
  }

  async function saveArticle() {
    setActionLoading('article');
    setMessage('');
    try {
      const plainText = htmlToText(themePreview.html);
      const article = await apiPost<Article>('/api/articles', {
        userId: currentUserId(),
        title,
        digest: plainText.slice(0, 120),
        markdown: themePreview.html,
        status: 'DRAFT',
        author: 'AI',
        sourceUrl: url,
        styleTemplateId: '',
      });
      setMessage(`文章已保存：${article.title}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存文章失败');
    } finally {
      setActionLoading('');
    }
  }

  async function saveTemplate() {
    setActionLoading('template');
    setMessage('');
    try {
      const learnedTemplate = buildLearnedTemplate(title, profile, primary, soft);
      const template = await apiPost<ArticleTemplate>('/api/templates', {
        id: '',
        userId: currentUserId(),
        name: `${title} 学习主题`,
        description: url ? `来自样式学习：${url}` : '来自样式学习',
        theme: learnedTemplate.theme,
        settings: {
          ...learnedTemplate.settings,
          source: 'style-learning',
          sourceUrl: url,
          sourceTitle: title,
          savedFrom: 'url-style-learning',
        },
        defaultTemplate: false,
      });
      await loadTemplates();
      setThemeChoice(template.id);
      setMessage(`模板已保存：${template.name}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存主题失败');
    } finally {
      setActionLoading('');
    }
  }

  function applyMarkdownTool(tool: MarkdownTool) {
    const editor = markdownEditorRef.current;
    if (!editor) return;

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = markdown.slice(start, end);
    const next = formatMarkdown(markdown, start, end, selected, tool);
    setMarkdown(next.value);
    requestAnimationFrame(() => {
      editor.focus();
      editor.setSelectionRange(next.selectionStart, next.selectionEnd);
    });
  }

  function resizeColumns(which: 'left' | 'middle', event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    const grid = gridRef.current;
    if (!grid) return;

    const startX = event.clientX;
    const startLeft = leftWidth;
    const startMiddle = middleWidth;
    const gridWidth = grid.getBoundingClientRect().width;
    const minLeft = 220;
    const minMiddle = 320;
    const minRight = 300;

    function onPointerMove(moveEvent: PointerEvent) {
      const delta = moveEvent.clientX - startX;
      if (which === 'left') {
        const nextLeft = clamp(startLeft + delta, minLeft, gridWidth - minMiddle - minRight - 20);
        setLeftWidth(nextLeft);
        setMiddleWidth(startMiddle + startLeft - nextLeft);
        return;
      }
      setMiddleWidth(clamp(startMiddle + delta, minMiddle, gridWidth - leftWidth - minRight - 20));
    }

    function onPointerUp() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.body.classList.remove('columnResizing');
    }

    document.body.classList.add('columnResizing');
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp, { once: true });
  }

  return (
    <main className="standalonePage styleLearningPage">
      <section
        ref={gridRef}
        className="styleLearningGrid"
        style={{ '--source-width': `${leftWidth}px`, '--editor-width': middleWidth > 0 ? `${middleWidth}px` : 'minmax(320px, .95fr)' } as React.CSSProperties}
      >
        <aside className="standalonePanel">
          <div className="panelTitleRow">
            <h2>学习列表</h2>
            <button type="button" onClick={loadRecords} title="刷新学习列表"><RefreshCw size={15} /></button>
          </div>
          <div className="pluginKeyBox">
            <span><KeyRound size={15} />浏览器插件密钥</span>
            <code>{apiKey || '加载中...'}</code>
            <button type="button" onClick={copyApiKey} disabled={!apiKey}>复制密钥</button>
          </div>
          <div className="learningRecordList">
            {records.map((record) => (
              <div key={record.id} className={`learningRecordItem${record.sourceUrl === url && record.title === title ? ' active' : ''}`}>
                <button type="button" onClick={() => applyRecord(record)}>
                  <strong>{record.title}</strong>
                  <span>{formatDateTime(record.createdAt)} · {record.assets?.length || 0} 张图</span>
                </button>
                <button type="button" className="iconDanger" onClick={() => void removeRecord(record)} disabled={actionLoading === record.id} title="删除学习记录">
                  {actionLoading === record.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}
                </button>
              </div>
            ))}
            {records.length === 0 && <p className="emptyState">暂无插件同步记录。打开公众号文章或后台文章列表，点击插件里的“学习样式”。</p>}
          </div>
          <label className="stackField">
            <span>我的主题</span>
            <select value={themeChoice} onChange={(event) => setThemeChoice(event.target.value)}>
              <option value="none">无主题，原样展示</option>
              <option value="learned">当前文章学习样式</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </select>
          </label>
          <div className="styleLearningActions">
            <button onClick={() => { window.location.hash = ''; }}><ArrowLeft size={17} />返回</button>
            <button onClick={copyHtml} disabled={!!actionLoading}>{actionLoading === 'copy' ? <Loader2 className="spin" size={17} /> : <Copy size={17} />}复制</button>
            <button onClick={saveArticle} disabled={!!actionLoading}>{actionLoading === 'article' ? <Loader2 className="spin" size={17} /> : <Save size={17} />}保存文章</button>
            <button onClick={saveTemplate} disabled={!!actionLoading}>{actionLoading === 'template' ? <Loader2 className="spin" size={17} /> : <Palette size={17} />}保存为主题</button>
          </div>
          {message && <p className="inlineMessage toastNotice" role="status">{message}</p>}
          <h2>样式摘要</h2>
          <dl className="summaryList">
            <div><dt>强调色</dt><dd>{primary}</dd></div>
            <div><dt>图片</dt><dd>{assets.length} 张</dd></div>
            <div><dt>预览</dt><dd>{themePreview.label}</dd></div>
            <div><dt>来源</dt><dd>{String(profile.source || '手动编辑')}</dd></div>
          </dl>
          {cover && (
            <figure className="coverPreview">
              <img src={cover} alt="封面" />
              <figcaption>封面图</figcaption>
            </figure>
          )}
          {warnings.map((warning) => <p className="warningText" key={warning}>{warning}</p>)}
        </aside>
        <button className="columnResizeHandle" onPointerDown={(event) => resizeColumns('left', event)} aria-label="调整内容来源宽度" />

        <section className="standaloneEditor">
          <label className="titleField">
            <span>文章标题</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <div className="markdownToolbar" aria-label="Markdown 编辑工具栏">
            <button type="button" onClick={() => applyMarkdownTool('bold')} title="加粗"><Bold size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('italic')} title="斜体"><Italic size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('underline')} title="下划线"><Underline size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('strike')} title="删除线"><Strikethrough size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('hr')} title="分割线"><Minus size={14} /></button>
            <span aria-hidden="true" />
            <button type="button" onClick={() => applyMarkdownTool('h1')} title="一级标题"><Heading1 size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('h2')} title="二级标题"><Heading2 size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('h3')} title="三级标题"><Heading3 size={14} /></button>
            <span aria-hidden="true" />
            <button type="button" onClick={() => applyMarkdownTool('link')} title="链接"><Link size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('quote')} title="引用"><Quote size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('inlineCode')} title="行内代码"><Code2 size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('codeBlock')} title="代码块"><Maximize2 size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('braces')} title="变量占位"><Braces size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('image')} title="图片"><Image size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('table')} title="表格"><Table2 size={14} /></button>
            <span aria-hidden="true" />
            <button type="button" onClick={() => applyMarkdownTool('ul')} title="无序列表"><List size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('ol')} title="有序列表"><ListOrdered size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('task')} title="任务列表"><ListChecks size={14} /></button>
            <button type="button" onClick={() => applyMarkdownTool('help')} title="Markdown 提示"><HelpCircle size={14} /></button>
          </div>
          <textarea
            ref={markdownEditorRef}
            className="markdownSourceEditor"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            spellCheck={false}
            aria-label="Markdown 原文编辑器"
          />
        </section>
        <button className="columnResizeHandle" onPointerDown={(event) => resizeColumns('middle', event)} aria-label="调整编辑器宽度" />

        <section className={`standalonePreview htmlPreview ${themePreview.themed ? 'themePreview' : 'plainPreview'}`} style={themePreview.style}>
          <article className={themePreview.className} dangerouslySetInnerHTML={{ __html: themePreview.html }} />
        </section>
      </section>
      <div
        ref={copySourceRef}
        className="richCopySource"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: themePreview.html }}
      />
    </main>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function formatMarkdown(source: string, start: number, end: number, selected: string, tool: MarkdownTool) {
  const lineStart = source.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEnd = source.indexOf('\n', end);
  const blockEnd = lineEnd === -1 ? source.length : lineEnd;
  const selectedOr = (fallback: string) => selected || fallback;
  const wrap = (before: string, after: string, fallback: string) => replaceSelection(source, start, end, `${before}${selectedOr(fallback)}${after}`, before.length, selectedOr(fallback).length);

  if (tool === 'bold') return wrap('**', '**', '加粗文字');
  if (tool === 'italic') return wrap('*', '*', '斜体文字');
  if (tool === 'underline') return wrap('<u>', '</u>', '下划线文字');
  if (tool === 'strike') return wrap('~~', '~~', '删除线文字');
  if (tool === 'inlineCode') return wrap('`', '`', 'code');
  if (tool === 'link') return wrap('[', '](https://example.com)', '链接文字');
  if (tool === 'image') return replaceSelection(source, start, end, `![${selectedOr('图片描述')}](https://example.com/image.png)`, 2, selectedOr('图片描述').length);
  if (tool === 'braces') return wrap('{{', '}}', '变量名');
  if (tool === 'hr') return insertBlock(source, start, end, '\n---\n');
  if (tool === 'table') return insertBlock(source, start, end, '\n| 标题 | 内容 |\n| --- | --- |\n| 示例 | 文本 |\n');
  if (tool === 'codeBlock') return insertBlock(source, start, end, `\n\`\`\`\n${selectedOr('代码内容')}\n\`\`\`\n`);
  if (tool === 'help') return insertBlock(source, start, end, '\n<!-- 支持 Markdown：# 标题、**加粗**、<u>下划线</u>、> 引用、- 列表、```代码块``` -->\n');

  if (tool === 'h1' || tool === 'h2' || tool === 'h3') {
    const level = tool === 'h1' ? '# ' : tool === 'h2' ? '## ' : '### ';
    return replaceLineRange(source, lineStart, blockEnd, selectedOr('标题'), (text) => addLinePrefix(text.replace(/^#{1,6}\s+/gm, ''), level));
  }
  if (tool === 'quote') return replaceLineRange(source, lineStart, blockEnd, selectedOr('引用内容'), (text) => addLinePrefix(text.replace(/^>\s?/gm, ''), '> '));
  if (tool === 'ul') return replaceLineRange(source, lineStart, blockEnd, selectedOr('列表项'), (text) => addLinePrefix(text.replace(/^[-*+]\s+/gm, ''), '- '));
  if (tool === 'ol') {
    return replaceLineRange(source, lineStart, blockEnd, selectedOr('列表项'), (text) => text.split('\n').map((line, index) => `${index + 1}. ${line.replace(/^\d+\.\s+/, '')}`).join('\n'));
  }
  if (tool === 'task') return replaceLineRange(source, lineStart, blockEnd, selectedOr('待办事项'), (text) => addLinePrefix(text.replace(/^- \[[ x]\]\s+/gm, ''), '- [ ] '));

  return { value: source, selectionStart: start, selectionEnd: end };
}

function replaceSelection(source: string, start: number, end: number, replacement: string, innerOffset: number, innerLength: number) {
  return {
    value: `${source.slice(0, start)}${replacement}${source.slice(end)}`,
    selectionStart: start + innerOffset,
    selectionEnd: start + innerOffset + innerLength,
  };
}

function insertBlock(source: string, start: number, end: number, block: string) {
  const replacement = block.startsWith('\n') && start > 0 && source[start - 1] !== '\n' ? block : block.trimStart();
  return replaceSelection(source, start, end, replacement, replacement.length, 0);
}

function replaceLineRange(source: string, lineStart: number, blockEnd: number, fallback: string, transform: (text: string) => string) {
  const current = source.slice(lineStart, blockEnd);
  const replacement = transform(current.trim() ? current : fallback);
  return {
    value: `${source.slice(0, lineStart)}${replacement}${source.slice(blockEnd)}`,
    selectionStart: lineStart,
    selectionEnd: lineStart + replacement.length,
  };
}

function addLinePrefix(text: string, prefix: string) {
  return text.split('\n').map((line) => `${prefix}${line}`).join('\n');
}

function templateListPath() {
  return `/api/templates?userId=${encodeURIComponent(currentUserId())}`;
}

function currentUserId() {
  try {
    const raw = localStorage.getItem('wechat_theme_user');
    const user = raw ? JSON.parse(raw) as LoginUser : null;
    return user?.id || 1;
  } catch {
    return 1;
  }
}

function buildLearnedTemplate(title: string, profile: Record<string, unknown>, primary: string, soft: string): ArticleTemplate {
  const elements = buildLearnedElements(profile, primary, soft);
  return {
    id: 'learned-current',
    userId: currentUserId(),
    name: `${title} 学习样式`,
    description: '',
    theme: {
      color: primary,
      primary,
      soft,
      text: elements.body.textColor,
      background: elements.body.backgroundColor,
      source: 'style-learning',
    },
    settings: {
      elements,
      lineGap: 1,
      background: 'white',
      contentPadding: 0,
      radius: 0,
      codeHighlight: true,
      styleSignature: buildStyleSignature(elements, primary, soft),
    },
    defaultTemplate: false,
  };
}

function buildLearnedElements(profile: Record<string, unknown>, primary: string, soft: string) {
  const elements = cloneElements(baseElementSettings);
  const article = readRecord(profile.article);
  const headings = readRecord(profile.headings);
  const paragraph = readRecord(profile.paragraph);
  const quote = readRecord(profile.quote);
  const image = readRecord(profile.image);

  elements.body = {
    ...elements.body,
    fontSize: readNumber(paragraph.fontSize, elements.body.fontSize),
    textColor: readString(article.color, elements.body.textColor),
    backgroundColor: readString(article.backgroundColor, elements.body.backgroundColor),
  };
  elements.h1 = buildHeadingSettings(elements.h1, readRecord(headings.h1), primary, soft, 3);
  elements.h2 = buildHeadingSettings(elements.h2, readRecord(headings.h2), primary, soft, 2);
  elements.h3 = buildHeadingSettings(elements.h3, readRecord(headings.h3), primary, soft, 2);
  elements.quote = {
    ...elements.quote,
    style: readString(quote.borderLeft, '').includes('0px') ? 1 : 0,
    textColor: readString(quote.color, elements.quote.textColor),
    backgroundColor: readString(quote.backgroundColor, soft),
    radius: readNumber(quote.borderRadius, elements.quote.radius),
  };
  elements.image = {
    ...elements.image,
    radius: readNumber(image.borderRadius, elements.image.radius),
  };
  elements.ul = { ...elements.ul, backgroundColor: soft };
  elements.ol = { ...elements.ol, backgroundColor: soft };
  elements.table = { ...elements.table, backgroundColor: soft };
  elements.chart = { ...elements.chart, textColor: primary, backgroundColor: soft };
  elements.link = { ...elements.link, textColor: primary, backgroundColor: primary };
  return elements;
}

function buildHeadingSettings(base: ElementSettings, source: Record<string, unknown>, primary: string, soft: string, fallbackStyle: number): ElementSettings {
  const backgroundColor = readString(source.backgroundColor, base.backgroundColor === '#d96b4a' ? primary : soft);
  const textColor = readString(source.color, base.textColor === '#d96b4a' ? primary : base.textColor);
  return {
    ...base,
    style: readString(source.borderLeft, '').includes('0px') ? 1 : fallbackStyle,
    fontSize: readNumber(source.fontSize, base.fontSize),
    textColor,
    backgroundColor,
    radius: readNumber(source.borderRadius, base.radius),
    align: readAlign(source.textAlign, base.align),
  };
}

function buildThemePreview(html: string, template?: ArticleTemplate) {
  if (!template) {
    return {
      html: sanitizePreviewHtml(html),
      label: '原样富文本',
      className: 'plainArticle',
      themed: false,
      style: {} as React.CSSProperties,
    };
  }

  const theme = template.theme || {};
  const settings = template.settings as SavedStyleSettings;
  const elements = isElementSettingsRecord(settings.elements) ? settings.elements : cloneElements(baseElementSettings);
  const primary = readString(theme.color, readString(theme.primary, '#d96b4a'));
  const soft = readString(theme.soft, '#fff6f0');
  const body = elements.body;
  const contentPadding = readNumber(settings.contentPadding, 0);
  const lineGap = readNumber(settings.lineGap, 1);
  const backgroundKey = typeof settings.background === 'string' && settings.background in backgroundMap ? settings.background : 'white';

  return {
    html: decorateArticleHtml(html),
    label: template.id === 'learned-current' ? '学习样式' : template.name,
    className: `wechatArticle ${articleClassNames(elements)}`,
    themed: true,
    style: {
      '--theme-color': primary,
      '--theme-soft': soft,
      '--article-padding': `${contentPadding}px`,
      '--article-radius': `${readNumber(settings.radius, 0)}px`,
      '--article-bg': backgroundMap[backgroundKey],
      '--body-text': body.textColor,
      '--article-font-size': `${body.fontSize}px`,
      '--article-line-height': String(1.75 + lineGap * 0.12),
      ...elementCssVariables(elements),
    } as React.CSSProperties,
  };
}

function stripFrontMatter(source: string) {
  if (!source.startsWith('---')) return source;
  const end = source.indexOf('\n---', 3);
  if (end < 0) return source;
  return source.slice(end + 4).trimStart();
}

function extractRawArticleHtml(sourceHtml: string, profile: Record<string, unknown>) {
  const fromProfile = readString(profile.rawHtml, '');
  if (fromProfile) return fromProfile;
  if (!sourceHtml) return '';
  const template = document.createElement('template');
  template.innerHTML = sourceHtml;
  return template.content.querySelector('#js_content')?.innerHTML || sourceHtml;
}

function sanitizePreviewHtml(html: string) {
  if (!html) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('script, iframe, object, embed, mp-common-profile').forEach((node) => node.remove());
  template.content.querySelectorAll('img').forEach((image) => {
    const source = image.getAttribute('src') || image.getAttribute('data-src') || image.getAttribute('data-original') || '';
    image.setAttribute('src', normalizePreviewAssetUrl(source));
    image.removeAttribute('data-src');
    image.removeAttribute('data-original');
    if (image.getAttribute('src')?.includes('/wechat-exports/')) {
      image.removeAttribute('crossorigin');
    }
  });
  return template.innerHTML;
}

function normalizePreviewAssetUrl(value: string) {
  if (!value.startsWith('/wechat-exports/')) return value;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  const apiBase = (env?.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
  return `${apiBase}${value}`;
}

function decorateArticleHtml(html: string) {
  return html
    .replace(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/g, '<h1><span>$1</span></h1>')
    .replace(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/g, '<h2><span>$1</span></h2>')
    .replace(/<h3(?:\s[^>]*)?>([\s\S]*?)<\/h3>/g, '<h3><span>$1</span></h3>');
}

function articleClassNames(elements: Record<ElementKey, ElementSettings>) {
  return [
    `h1-style-${elements.h1.style}`,
    `h2-style-${elements.h2.style}`,
    `h3-style-${elements.h3.style}`,
    `code-style-${elements.code.style}`,
    `ul-style-${elements.ul.style}`,
    `ol-style-${elements.ol.style}`,
    `quote-style-${elements.quote.style}`,
    `table-style-${elements.table.style}`,
    `image-style-${elements.image.style}`,
    `chart-style-${elements.chart.style}`,
    `link-style-${elements.link.style}`,
    elements.code.marker === 'plain' ? 'code-plain' : '',
  ].filter(Boolean).join(' ');
}

function elementCssVariables(elements: Record<ElementKey, ElementSettings>) {
  return {
    '--h1-color': elements.h1.textColor,
    '--h1-size': `${elements.h1.fontSize}px`,
    '--h1-align': elements.h1.align,
    '--h1-radius': `${elements.h1.radius}px`,
    '--h1-bg': elements.h1.backgroundColor,
    '--h2-color': elements.h2.textColor,
    '--h2-size': `${elements.h2.fontSize}px`,
    '--h2-align': elements.h2.align,
    '--h2-radius': `${elements.h2.radius}px`,
    '--h2-bg': elements.h2.backgroundColor,
    '--h3-color': elements.h3.textColor,
    '--h3-size': `${elements.h3.fontSize}px`,
    '--h3-align': elements.h3.align,
    '--h3-radius': `${elements.h3.radius}px`,
    '--h3-bg': elements.h3.backgroundColor,
    '--link-color': elements.link.textColor,
    '--link-size': `${elements.link.fontSize}px`,
    '--link-decoration': elements.link.marker === 'none' ? 'none' : 'underline',
    '--link-line-color': elements.link.backgroundColor,
    '--quote-radius': `${elements.quote.radius}px`,
    '--quote-bg': elements.quote.backgroundColor,
    '--quote-color': elements.quote.textColor,
    '--quote-size': `${elements.quote.fontSize}px`,
    '--quote-align': elements.quote.align,
    '--list-radius': `${elements.ul.radius}px`,
    '--list-bg': elements.ul.backgroundColor,
    '--list-color': elements.ul.textColor,
    '--list-size': `${elements.ul.fontSize}px`,
    '--ordered-list-radius': `${elements.ol.radius}px`,
    '--ordered-list-bg': elements.ol.backgroundColor,
    '--ordered-list-color': elements.ol.textColor,
    '--ordered-list-size': `${elements.ol.fontSize}px`,
    '--code-radius': `${elements.code.radius}px`,
    '--code-bg': elements.code.backgroundColor,
    '--code-color': elements.code.textColor,
    '--code-size': `${elements.code.fontSize}px`,
    '--code-align': elements.code.align,
    '--table-radius': `${elements.table.radius}px`,
    '--table-bg': elements.table.backgroundColor,
    '--table-color': elements.table.textColor,
    '--table-size': `${elements.table.fontSize}px`,
    '--table-align': elements.table.align,
    '--image-radius': `${elements.image.radius}px`,
    '--image-bg': elements.image.backgroundColor,
    '--chart-radius': `${elements.chart.radius}px`,
    '--chart-bg': elements.chart.backgroundColor,
    '--chart-color': elements.chart.textColor,
    '--chart-size': `${elements.chart.fontSize}px`,
    '--chart-align': elements.chart.align,
  };
}

function cloneElements(elements: Record<ElementKey, ElementSettings>) {
  return Object.fromEntries(Object.entries(elements).map(([key, value]) => [key, { ...value }])) as Record<ElementKey, ElementSettings>;
}

function isElementSettingsRecord(value: unknown): value is Record<ElementKey, ElementSettings> {
  if (!value || typeof value !== 'object') return false;
  return ['body', 'h1', 'h2', 'h3', 'code', 'ul', 'ol', 'quote', 'table', 'image', 'chart', 'link'].every((key) => {
    const item = (value as Record<string, unknown>)[key];
    return !!item && typeof item === 'object' && typeof (item as ElementSettings).fontSize === 'number';
  });
}

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function readString(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function readNumber(value: unknown, fallback: number) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function readAlign(value: unknown, fallback: ElementSettings['align']) {
  return value === 'center' || value === 'right' || value === 'left' ? value : fallback;
}

function buildStyleSignature(elements: Record<ElementKey, ElementSettings>, primary: string, soft: string) {
  return [
    primary,
    soft,
    elements.body.fontSize,
    elements.body.textColor,
    elements.h1.style,
    elements.h1.fontSize,
    elements.h2.style,
    elements.quote.backgroundColor,
    elements.image.radius,
  ].join('|');
}

function htmlToText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatDateTime(value: string) {
  if (!value) return '未知时间';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function buildInlineHtml(html: string, color: string, soft: string) {
  return html
    .replace(/<h1>/g, `<h1 style="margin:0 0 24px;color:${color};font-size:28px;line-height:1.35;text-align:center;">`)
    .replace(/<h2>/g, `<h2 style="margin:30px 0 18px;padding:12px 16px;border-left:5px solid ${color};background:${soft};color:${color};font-size:21px;">`)
    .replace(/<p>/g, '<p style="margin:16px 0;color:#303847;font-size:16px;line-height:1.9;">')
    .replace(/<blockquote>/g, `<blockquote style="margin:20px 0;padding:14px 16px;border-left:5px solid ${color};background:${soft};color:#4b5565;">`);
}

async function copyRichHtml(html: string, sourceElement: HTMLElement | null) {
  const fullHtml = `<!doctype html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`;
  const text = sourceElement?.innerText || html.replace(/<[^>]+>/g, '');

  const copiedByEvent = copyWithClipboardEvent(fullHtml, text);
  if (copiedByEvent) return;

  if (sourceElement) {
    const selection = window.getSelection();
    const range = document.createRange();
    selection?.removeAllRanges();
    range.selectNodeContents(sourceElement);
    selection?.addRange(range);
    const copied = document.execCommand('copy');
    selection?.removeAllRanges();
    if (copied) return;
  }

  if (navigator.clipboard?.write && window.ClipboardItem) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([fullHtml], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        }),
      ]);
      return;
    } catch {
      // Some browser shells expose the API but reject rich clipboard writes.
    }
  }

  await navigator.clipboard.writeText(html);
}

function copyWithClipboardEvent(html: string, text: string) {
  let copied = false;
  const onCopy = (event: ClipboardEvent) => {
    event.preventDefault();
    event.clipboardData?.setData('text/html', html);
    event.clipboardData?.setData('text/plain', text);
    copied = true;
  };

  document.addEventListener('copy', onCopy, { once: true });
  const commandCopied = document.execCommand('copy');
  document.removeEventListener('copy', onCopy);
  return copied && commandCopied;
}
