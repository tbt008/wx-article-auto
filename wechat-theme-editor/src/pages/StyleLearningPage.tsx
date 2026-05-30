import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button, Input, Message, Select } from '@arco-design/web-react';
import {
  ArrowLeft,
  Copy,
  Loader2,
  Palette,
  Save,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Editor } from '@bytemd/react';
import gfm from '@bytemd/plugin-gfm';
import gfmLocale from '@bytemd/plugin-gfm/locales/zh_Hans.json';
import highlight from '@bytemd/plugin-highlight';
import bytemdLocale from 'bytemd/locales/zh_Hans.json';
import 'bytemd/dist/index.css';
import { marked } from 'marked';
import { apiDelete, apiGet, apiPost } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
const Option = Select.Option;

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

type StyleLearningPageProps = {
  userId: number;
};

type ThemeChoice = 'none' | 'learned' | string;

type ElementKey = 'body' | 'h1' | 'h2' | 'h3' | 'code' | 'ul' | 'ol' | 'quote' | 'table' | 'image' | 'chart' | 'link';
type MarkdownBlockType = 'h1' | 'h2' | 'h3' | 'p' | 'quote' | 'ul' | 'ol';

type MarkdownBlock = {
  type: MarkdownBlockType;
  html: string;
  text: string;
};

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

const sampleMarkdown = `# 公众号样式复制稿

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

const bytemdPlugins = [
  gfm({ locale: gfmLocale }),
  highlight(),
];

export function StyleLearningPage({ userId }: StyleLearningPageProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('公众号样式复制稿');
  const [markdown, setMarkdown] = useState(sampleMarkdown);
  const [sourceHtml, setSourceHtml] = useState('');
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [assets, setAssets] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [templates, setTemplates] = useState<ArticleTemplate[]>([]);
  const [records, setRecords] = useState<StyleLearningRecord[]>([]);
  const [deleteRecord, setDeleteRecord] = useState<StyleLearningRecord | null>(null);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('none');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [message, setMessage] = useState('');
  const [leftWidth, setLeftWidth] = useState(300);
  const [middleWidth, setMiddleWidth] = useState(0);
  const gridRef = useRef<HTMLElement>(null);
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
  }, [userId]);

  useEffect(() => {
    if (!message) return undefined;

    const timer = window.setTimeout(() => {
      setMessage((current) => (current === message ? '' : current));
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [message]);

  const previewHtml = useMemo(() => marked.parse(markdown) as string, [markdown]);
  const primary = typeof profile.primary === 'string' ? profile.primary : '#d86b47';
  const soft = typeof profile.soft === 'string' ? profile.soft : '#fff6ef';
  const cover = typeof profile.cover === 'string' ? profile.cover : assets[0] || '';
  const visibleRecords = useMemo(() => records.filter(isArticleRecord), [records]);
  const selectedTemplate = templates.find((template) => template.id === themeChoice);
  const rawArticleHtml = useMemo(() => extractRawArticleHtml(sourceHtml, profile), [profile, sourceHtml]);
  const editedRawArticleHtml = useMemo(() => mergeMarkdownIntoRawArticle(rawArticleHtml, markdown, title), [markdown, rawArticleHtml, title]);
  const displayHtml = (themeChoice === 'none' || themeChoice === 'learned') && rawArticleHtml ? editedRawArticleHtml : previewHtml;
  const themePreview = useMemo(() => buildThemePreview(displayHtml, themeChoice === 'learned' ? buildLearnedTemplate(userId, title, profile, primary, soft) : selectedTemplate), [displayHtml, profile, primary, selectedTemplate, soft, themeChoice, title, userId]);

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
      Message.warning('请先粘贴微信公众号文章链接');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const result = await apiPost<StyleLearningResult>('/api/style-learning/parse-url', { url: target });
      const nextMarkdown = stripFrontMatter(result.markdown || sampleMarkdown);
      setTitle(result.title || '公众号样式复制稿');
      setMarkdown(nextMarkdown);
      setSourceHtml(result.html || '');
      setProfile(result.styleProfile || {});
      setAssets(result.assets || []);
      setWarnings(result.warnings || []);
      setThemeChoice('learned');
      setMessage('样式复制完成');
      Message.success('样式复制完成');
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '解析失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setLoading(false);
    }
  }

  async function loadTemplates() {
    try {
      setTemplates(await apiGet<ArticleTemplate[]>(templateListPath(userId)));
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '主题加载失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    }
  }

  async function loadRecords() {
    try {
      setRecords(await apiGet<StyleLearningRecord[]>(`/api/style-learning/records?userId=${encodeURIComponent(userId)}`));
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '学习列表加载失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    }
  }

  function applyRecord(record: StyleLearningRecord) {
    setUrl(record.sourceUrl || '');
    setTitle(record.title || '公众号样式复制稿');
    setMarkdown(stripFrontMatter(record.markdown || sampleMarkdown));
    setSourceHtml(record.html || '');
    setProfile(record.styleProfile || {});
    setAssets(record.assets || []);
    setWarnings([]);
    setThemeChoice('learned');
    setMessage(`已加载学习记录：${record.title}`);
    Message.success(`已加载学习记录：${record.title}`);
  }

  async function removeRecord(record: StyleLearningRecord) {
    setActionLoading(record.id);
    setMessage('');
    try {
      await apiDelete(`/api/style-learning/records/${record.id}?userId=${encodeURIComponent(userId)}`);
      setRecords((prev) => prev.filter((item) => item.id !== record.id));
      setMessage('学习记录已删除');
      Message.success('学习记录已删除');
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '删除学习记录失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setActionLoading('');
      setDeleteRecord(null);
    }
  }

  async function copyHtml() {
    setActionLoading('copy');
    setMessage('');
    try {
      await copyRichHtml(themePreview.html, copySourceRef.current);
      setMessage('已复制公众号富文本');
      Message.success('已复制公众号富文本');
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '复制失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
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
        userId,
        title,
        digest: plainText.slice(0, 120),
        markdown: themePreview.html,
        status: 'DRAFT',
        author: 'AI',
        sourceUrl: url,
        styleTemplateId: '',
      });
      setMessage(`文章已保存：${article.title}`);
      Message.success(`文章已保存：${article.title}`);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '保存文章失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setActionLoading('');
    }
  }

  async function saveTemplate() {
    setActionLoading('template');
    setMessage('');
    try {
      const learnedTemplate = buildLearnedTemplate(userId, title, profile, primary, soft);
      const template = await apiPost<ArticleTemplate>('/api/templates', {
        id: '',
        userId,
        name: `${title} 学习主题`,
        description: url ? `来自样式复制：${url}` : '来自样式复制',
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
      Message.success(`模板已保存：${template.name}`);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '保存主题失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setActionLoading('');
    }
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
            <Button htmlType="button" onClick={loadRecords} title="刷新学习列表"><RefreshCw size={15} /></Button>
          </div>
          <div className="learningRecordList">
            {visibleRecords.map((record) => (
              <div key={record.id} className={`learningRecordItem${record.sourceUrl === url && record.title === title ? ' active' : ''}`}>
                <button type="button" onClick={() => applyRecord(record)}>
                  {recordCover(record) ? <img src={recordCover(record)} alt="" /> : <span className="recordCoverEmpty" aria-hidden="true" />}
                  <span>
                    <strong>{record.title}</strong>
                    <small>{recordDigest(record) || '无摘要'}</small>
                    <em>{formatDateTime(record.createdAt)} · {record.assets?.length || 0} 张图</em>
                  </span>
                </button>
                <Button htmlType="button" className="iconDanger" status="danger" onClick={() => setDeleteRecord(record)} disabled={actionLoading === record.id} title="删除学习记录">
                  {actionLoading === record.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}
                </Button>
              </div>
            ))}
            {visibleRecords.length === 0 && <p className="emptyState">暂无学习记录。</p>}
          </div>
          <label className="stackField">
            <span>我的主题</span>
            <Select value={themeChoice} onChange={(value) => setThemeChoice(value)}>
              <Option value="none">无主题，原样展示</Option>
              <Option value="learned">当前文章复制样式</Option>
              {templates.map((template) => (
                <Option key={template.id} value={template.id}>{template.name}</Option>
              ))}
            </Select>
          </label>
          <div className="styleLearningActions">
            <Button onClick={() => { window.location.hash = ''; }}><ArrowLeft size={17} />返回</Button>
            <Button onClick={copyHtml} disabled={!!actionLoading}>{actionLoading === 'copy' ? <Loader2 className="spin" size={17} /> : <Copy size={17} />}复制</Button>
            <Button onClick={saveArticle} disabled={!!actionLoading}>{actionLoading === 'article' ? <Loader2 className="spin" size={17} /> : <Save size={17} />}保存文章</Button>
            <Button type="primary" onClick={saveTemplate} disabled={!!actionLoading}>{actionLoading === 'template' ? <Loader2 className="spin" size={17} /> : <Palette size={17} />}保存为主题</Button>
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
            <Input value={title} onChange={setTitle} />
          </label>
          <div className="markdownByteEditor">
            <Editor
              value={markdown}
              plugins={bytemdPlugins}
              locale={bytemdLocale}
              mode="split"
              placeholder="在这里编辑 Markdown，右侧可实时预览排版效果"
              previewDebounce={120}
              editorConfig={{
                lineWrapping: true,
                spellcheck: false,
              }}
              onChange={setMarkdown}
            />
          </div>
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
      <ConfirmDialog
        open={!!deleteRecord}
        title="删除学习记录"
        description={deleteRecord ? `确定删除学习记录“${deleteRecord.title}”吗？删除后不可恢复。` : ''}
        loading={!!actionLoading && actionLoading === deleteRecord?.id}
        onOpenChange={(open) => {
          if (!open) setDeleteRecord(null);
        }}
        onConfirm={() => {
          if (deleteRecord) void removeRecord(deleteRecord);
        }}
      />
    </main>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function isArticleRecord(record: StyleLearningRecord) {
  const title = record.title.trim();
  if (!title || /^(产品推荐|商品推荐|广告|推广|推荐)$/i.test(title)) return false;
  return Boolean(record.sourceUrl || record.html || record.markdown);
}

function recordCover(record: StyleLearningRecord) {
  const profileCover = typeof record.styleProfile?.cover === 'string' ? record.styleProfile.cover : '';
  return [profileCover, ...(record.assets || [])].find((asset) => typeof asset === 'string' && asset.trim()) || '';
}

function recordDigest(record: StyleLearningRecord) {
  const text = htmlToText(record.html) || stripFrontMatter(record.markdown || '').replace(/[#>*_`[\]()!-]/g, ' ');
  return text.replace(/\s+/g, ' ').trim().slice(0, 32);
}

function templateListPath(userId: number) {
  return `/api/templates?userId=${encodeURIComponent(userId)}`;
}

function buildLearnedTemplate(userId: number, title: string, profile: Record<string, unknown>, primary: string, soft: string): ArticleTemplate {
  const elements = buildLearnedElements(profile, primary, soft);
  return {
    id: 'learned-current',
    userId,
    name: `${title} 复制样式`,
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
  if (!template || template.id === 'learned-current') {
    return {
      html: sanitizePreviewHtml(html),
      label: template?.id === 'learned-current' ? '公众号原样 DOM' : '原样富文本',
      className: 'plainArticle rawWechatArticle',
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
    label: template.id === 'learned-current' ? '复制样式' : template.name,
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

function mergeMarkdownIntoRawArticle(rawHtml: string, markdownSource: string, fallbackTitle: string) {
  if (!rawHtml) return marked.parse(markdownSource) as string;
  const blocks = extractMarkdownBlocks(markdownSource, fallbackTitle);
  if (blocks.length === 0) return rawHtml;

  const template = document.createElement('template');
  template.innerHTML = rawHtml;
  const counters: Record<MarkdownBlockType, number> = { h1: 0, h2: 0, h3: 0, p: 0, quote: 0, ul: 0, ol: 0 };

  for (const type of ['h1', 'h2', 'h3', 'quote', 'ul', 'ol', 'p'] as MarkdownBlockType[]) {
    const nodes = findEditableRawNodes(template.content, type);
    const values = blocks.filter((block) => block.type === type);
    nodes.forEach((node) => {
      const block = values[counters[type]];
      if (!block) return;
      counters[type] += 1;
      replaceNodeContent(node, block);
    });
  }

  return template.innerHTML;
}

function extractMarkdownBlocks(markdownSource: string, fallbackTitle: string): MarkdownBlock[] {
  const html = marked.parse(stripExportMeta(markdownSource || '')) as string;
  const template = document.createElement('template');
  template.innerHTML = html;
  const blocks: MarkdownBlock[] = [];

  template.content.querySelectorAll('h1, h2, h3, p, blockquote, ul, ol').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const text = htmlToText(node.innerHTML).trim();
    if (!text || isExportMetaText(text)) return;
    const tag = node.tagName.toLowerCase();
    const type: MarkdownBlockType = tag === 'blockquote' ? 'quote' : tag as MarkdownBlockType;
    blocks.push({ type, html: node.innerHTML, text });
  });

  const hasTitle = blocks.some((block) => block.type === 'h1');
  if (!hasTitle && fallbackTitle.trim()) {
    blocks.unshift({ type: 'h1', html: escapeHtml(fallbackTitle.trim()), text: fallbackTitle.trim() });
  }

  return blocks;
}

function stripExportMeta(source: string) {
  return stripFrontMatter(source)
    .split('\n')
    .filter((line) => !isExportMetaText(line.replace(/^#+\s*/, '').trim()))
    .join('\n')
    .trim();
}

function isExportMetaText(text: string) {
  return /^(原文链接|发布时间|作者|摘要|封面|来源|标题)\s*[：:]/.test(text.trim());
}

function findEditableRawNodes(root: DocumentFragment, type: MarkdownBlockType) {
  const selector = type === 'quote' ? 'blockquote' : type;
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
    .filter((node) => !node.closest('mp-common-profile,.wechatProfileCard'))
    .filter((node) => htmlToText(node.innerHTML).trim().length > 0);
}

function replaceNodeContent(node: HTMLElement, block: MarkdownBlock) {
  if (block.type === 'ul' || block.type === 'ol') {
    node.innerHTML = block.html;
    return;
  }
  const target = findDeepestTextContainer(node);
  target.innerHTML = block.html;
}

function findDeepestTextContainer(node: HTMLElement): HTMLElement {
  const children = Array.from(node.children)
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .filter((child) => htmlToText(child.innerHTML).trim().length > 0);
  if (children.length !== 1) return node;
  const child = children[0];
  if (['IMG', 'SVG', 'VIDEO', 'AUDIO', 'MP-COMMON-PROFILE'].includes(child.tagName)) return node;
  return findDeepestTextContainer(child);
}

function sanitizePreviewHtml(html: string) {
  if (!html) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('script, iframe, object, embed').forEach((node) => node.remove());
  template.content.querySelectorAll('mp-common-profile').forEach((node) => {
    node.replaceWith(renderProfileCard(node as HTMLElement));
  });
  template.content.querySelectorAll('img').forEach((image) => {
    const source = pickPreviewImageSource(image);
    image.setAttribute('src', normalizePreviewAssetUrl(source));
    image.removeAttribute('data-src');
    image.removeAttribute('data-original');
    if (image.getAttribute('src')?.includes('/wechat-exports/')) {
      image.removeAttribute('crossorigin');
    }
  });
  return template.innerHTML;
}

function renderProfileCard(profile: HTMLElement) {
  const card = document.createElement('section');
  card.className = 'wechatProfileCard';
  const headimg = profile.getAttribute('data-headimg') || '';
  const nickname = profile.getAttribute('data-nickname') || '公众号';
  const signature = profile.getAttribute('data-signature') || '';
  const alias = profile.getAttribute('data-alias') || '';
  card.innerHTML = `
    <div class="wechatProfileCardInner">
      ${headimg ? `<img src="${escapeAttribute(headimg)}" alt="">` : '<span class="wechatProfileLogo"></span>'}
      <div>
        <strong>${escapeHtml(nickname)}</strong>
        <p>${escapeHtml(signature)}</p>
        <small>${escapeHtml(alias || '公众号')}</small>
      </div>
      <span class="wechatProfileArrow">›</span>
    </div>
  `;
  return card;
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pickPreviewImageSource(image: HTMLImageElement) {
  const src = image.getAttribute('src') || '';
  if (src && !isWechatImagePlaceholder(src)) return src;
  return image.getAttribute('data-src') || image.getAttribute('data-original') || src;
}

function isWechatImagePlaceholder(value: string) {
  const source = value.trim().toLowerCase();
  return !source || source.startsWith('data:image/svg+xml') || source.includes('wx_img_placeholder') || source.includes('js_img_placeholder');
}

function normalizePreviewAssetUrl(value: string) {
  if (!value.startsWith('/wechat-exports/')) return value;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  const apiBase = env?.VITE_API_BASE_URL?.replace(/\/+$/, '');
  return apiBase ? `${apiBase}${value}` : value;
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
