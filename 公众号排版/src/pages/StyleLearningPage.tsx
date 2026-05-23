import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Copy, Loader2, Palette, Save, Wand2 } from 'lucide-react';
import { marked } from 'marked';
import { apiPost } from '../api';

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
  name: string;
};

const sampleMarkdown = `# 公众号样式学习稿

粘贴一篇微信公众号链接，系统会抓取文章内容并提取标题、正文、图片和基础样式线索。

## 在线编辑

解析完成后，你可以在这里继续改正文，右侧会实时预览公众号排版效果。

> 如果链接受限，系统会保留来源并生成可编辑兜底稿。
`;

export function StyleLearningPage() {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('公众号样式学习稿');
  const [markdown, setMarkdown] = useState(sampleMarkdown);
  const [sourceHtml, setSourceHtml] = useState('');
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [assets, setAssets] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const copySourceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const incomingUrl = params.get('url');
    if (incomingUrl) {
      setUrl(incomingUrl);
      void parseUrl(incomingUrl);
    }
  }, []);

  const previewHtml = useMemo(() => sourceHtml || marked.parse(markdown) as string, [sourceHtml, markdown]);
  const primary = typeof profile.primary === 'string' ? profile.primary : '#d86b47';
  const soft = typeof profile.soft === 'string' ? profile.soft : '#fff6ef';
  const cover = typeof profile.cover === 'string' ? profile.cover : assets[0] || '';

  async function parseUrl(target = url) {
    if (!target.trim()) {
      setMessage('请先粘贴微信公众号文章链接');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const result = await apiPost<StyleLearningResult>('/api/style-learning/parse-url', { url: target });
      setTitle(result.title || '公众号样式学习稿');
      setMarkdown(result.markdown || sampleMarkdown);
      setSourceHtml(result.html || '');
      setProfile(result.styleProfile || {});
      setAssets(result.assets || []);
      setWarnings(result.warnings || []);
      setMessage('样式学习完成');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '解析失败');
    } finally {
      setLoading(false);
    }
  }

  async function copyHtml() {
    await copyRichHtml(sourceHtml || buildInlineHtml(previewHtml, primary, soft), copySourceRef.current);
    setMessage('已复制公众号富文本');
  }

  async function saveArticle() {
    const article = await apiPost<Article>('/api/articles', {
      title,
      digest: markdown.slice(0, 120),
      markdown,
      status: 'DRAFT',
      author: 'AI',
      sourceUrl: url,
      styleTemplateId: '',
    });
    setMessage(`文章已保存：${article.title}`);
  }

  async function saveTemplate() {
    const template = await apiPost<ArticleTemplate>('/api/style-learning/templates', {
      name: `${title} 样式模板`,
      sourceUrl: url,
      styleProfile: profile,
      settings: { primary, soft },
    });
    setMessage(`模板已保存：${template.name}`);
  }

  return (
    <main className="standalonePage styleLearningPage">
      <header className="standaloneHeader">
        <button onClick={() => { window.location.hash = ''; }}><ArrowLeft size={18} />返回原编辑器</button>
        <div><h1>样式学习编辑器</h1><p>输入微信公众号链接，学习样式并在线编辑</p></div>
        <div className="standaloneActions">
          <button onClick={copyHtml}><Copy size={17} />复制</button>
          <button onClick={saveArticle}><Save size={17} />保存文章</button>
          <button onClick={saveTemplate}><Palette size={17} />保存模板</button>
        </div>
      </header>

      <section className="styleLearningGrid">
        <aside className="standalonePanel">
          <h2>内容来源</h2>
          <label className="stackField">
            <span>微信公众号链接</span>
            <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://mp.weixin.qq.com/s/..." />
          </label>
          <button className="primaryWide" onClick={() => parseUrl()} disabled={loading}>
            {loading ? <Loader2 className="spin" size={18} /> : <Wand2 size={18} />}学习样式
          </button>
          {message && <p className="inlineMessage">{message}</p>}
          <h2>样式摘要</h2>
          <dl className="summaryList">
            <div><dt>强调色</dt><dd>{primary}</dd></div>
            <div><dt>图片</dt><dd>{assets.length} 张</dd></div>
            <div><dt>预览</dt><dd>{sourceHtml ? '原文 HTML' : 'Markdown'}</dd></div>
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

        <section className="standaloneEditor">
          <label className="titleField">
            <span>文章标题</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <textarea value={markdown} onChange={(event) => setMarkdown(event.target.value)} spellCheck={false} />
        </section>

        <section className={`standalonePreview ${sourceHtml ? 'htmlPreview' : ''}`} style={{ '--learned-color': primary, '--learned-soft': soft } as React.CSSProperties}>
          <article dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </section>
      </section>
      <div
        ref={copySourceRef}
        className="richCopySource"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: buildInlineHtml(previewHtml, primary, soft) }}
      />
    </main>
  );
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
