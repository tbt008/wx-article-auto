import { useMemo, useState } from 'react';
import { Copy, FileCode2, Image, List, ListOrdered, Monitor, Palette, Pilcrow, Quote, Smartphone, Table2, Type } from 'lucide-react';
import { marked } from 'marked';

type ThemeKey = 'red' | 'blue' | 'orange' | 'purple' | 'pink' | 'green' | 'jade' | 'gold';
type DeviceMode = 'desktop' | 'mobile';
type BackgroundKey = 'white' | 'warm' | 'pink' | 'border';
type ElementKey = 'body' | 'h1' | 'h2' | 'h3' | 'code' | 'ul' | 'ol' | 'quote' | 'table' | 'image' | 'chart';

type Theme = {
  name: string;
  color: string;
  soft: string;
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

const themes: Record<ThemeKey, Theme> = {
  red: { name: '中国红', color: '#e53935', soft: '#fff5f4' },
  blue: { name: '科技蓝', color: '#2f6df6', soft: '#f2f7ff' },
  orange: { name: '暖阳橙', color: '#f47b20', soft: '#fff7ef' },
  purple: { name: '典雅紫', color: '#8b3fd6', soft: '#faf5ff' },
  pink: { name: '柔和粉', color: '#e76688', soft: '#fff4f7' },
  green: { name: '青草绿', color: '#2e7d32', soft: '#f3fbf5' },
  jade: { name: '翡翠绿', color: '#19aa8d', soft: '#effbf8' },
  gold: { name: '古铜金', color: '#b67c24', soft: '#fff8ec' },
};

const backgroundMap: Record<BackgroundKey, string> = {
  white: '#ffffff',
  warm: '#fffdf7',
  pink: '#fff5f5',
  border: '#f8fafc',
};

const elementNames: Record<ElementKey, string> = {
  body: '正文',
  h1: '一级标题',
  h2: '二级标题',
  h3: '三级标题',
  code: '代码块',
  ul: '无序列表',
  ol: '有序列表',
  quote: '引用',
  table: '表格',
  image: '图片',
  chart: '流程图/图表',
};

const elementIcons: Record<ElementKey, React.ReactNode> = {
  body: <Pilcrow size={18} />,
  h1: <Type size={18} />,
  h2: <Type size={18} />,
  h3: <Type size={18} />,
  code: <FileCode2 size={18} />,
  ul: <List size={18} />,
  ol: <ListOrdered size={18} />,
  quote: <Quote size={18} />,
  table: <Table2 size={18} />,
  image: <Image size={18} />,
  chart: <Palette size={18} />,
};

const baseSettings: Record<ElementKey, ElementSettings> = {
  body: { style: 0, advanced: true, fontSize: 16, textColor: '#303847', backgroundColor: '#ffffff', radius: 0, align: 'left', marker: 'default' },
  h1: { style: 0, advanced: false, fontSize: 28, textColor: '#ffffff', backgroundColor: '#8b3fd6', radius: 0, align: 'center', marker: 'default' },
  h2: { style: 3, advanced: false, fontSize: 22, textColor: '#ffffff', backgroundColor: '#8b3fd6', radius: 8, align: 'center', marker: 'default' },
  h3: { style: 1, advanced: false, fontSize: 19, textColor: '#8b3fd6', backgroundColor: '#faf5ff', radius: 8, align: 'left', marker: 'default' },
  code: { style: 0, advanced: true, fontSize: 14, textColor: '#fa8c16', backgroundColor: '#151b22', radius: 12, align: 'left', marker: 'mac' },
  ul: { style: 0, advanced: true, fontSize: 16, textColor: '#303847', backgroundColor: '#ffffff', radius: 10, align: 'left', marker: 'disc' },
  ol: { style: 0, advanced: true, fontSize: 16, textColor: '#303847', backgroundColor: '#ffffff', radius: 10, align: 'left', marker: 'decimal' },
  quote: { style: 0, advanced: true, fontSize: 16, textColor: '#4b5565', backgroundColor: '#faf5ff', radius: 8, align: 'left', marker: 'default' },
  table: { style: 0, advanced: true, fontSize: 14, textColor: '#303847', backgroundColor: '#ffffff', radius: 8, align: 'left', marker: 'default' },
  image: { style: 0, advanced: true, fontSize: 14, textColor: '#303847', backgroundColor: '#ffffff', radius: 10, align: 'center', marker: 'default' },
  chart: { style: 0, advanced: true, fontSize: 14, textColor: '#303847', backgroundColor: '#f8fafc', radius: 10, align: 'center', marker: 'default' },
};

const titleStyles = ['背景+下划线效果', '马克笔高亮效果', '折角效果', '主题一级标题效果', '主题二级标题效果'];
const codeStyles = ['深色 Mac 风格', '浅色卡片', '提示词块'];
const listStyles = ['默认', '实心圆圈', '空心圆圈', '对勾', '星标'];
const imageStyles = ['圆角图片', '相框图片', '投影图片'];
const genericStyles = ['默认样式', '边框卡片', '柔和背景'];

const initialMarkdown = `# 猫来公众号编辑器是什么？

这是一个强大的**飞书文档转换工具**，
可以帮助你快速将飞书文档转换为美观的公众号文章，并支持多种风格。

## 二级标题：Markdown 基础语法说明

### 三级标题：1. 标题：让你的内容层次分明

用 \`#\` 号来创建标题。标题从 \`#\` 开始，\`#\` 的数量表示标题的级别。

\`\`\`markdown
# 一级标题

## 二级标题

### 三级标题
\`\`\`

---

### 2. 段落与换行：自然流畅

Markdown 中的段落就是一行接一行的文本。要创建新段落，只需在两行文本之间空一行。

### 3. 字体样式：强调你的文字

- **粗体**：用两个星号或下划线包裹文字，如 \`**粗体**\` 或 \`__粗体__\`。
- _斜体_：用一个星号或下划线包裹文字，如 \`*斜体*\` 或 \`_斜体_\`。
- ~~删除线~~：用两个波浪线包裹文字，如 \`~~删除线~~\`。

**有序列表**

1. 有序列表项 1
2. 有序列表项 2
3. 有序列表项 3

### 5. 图片：丰富内容

![](https://pub-e0d15de14dd443999b745f73c24cc129.r2.dev/uploads/1758521621096-%E6%A1%8C%E9%9D%A2%E6%89%8B%E5%8A%9Elogo.jpg)

> 这是一个引用
>
> > 这是一个嵌套引用

\`\`\`javascript
console.log("Hello, 猫来公众号编辑器");
console.log("Hello, 猫来公众号编辑器");
\`\`\`

|项目人员|年龄|微信号|
|--|--|--|
| \`张三\` |18|YLB0109|
| \`李四\` |20|yq2419731931|
| \`王五\` |22|thinkasany|

\`\`\`mermaid
graph LR
  A[GraphCommand] --> B[update]
  A --> C[goto]
  A --> D[send]
\`\`\``;

export function App() {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [themeKey, setThemeKey] = useState<ThemeKey>('orange');
  const [device, setDevice] = useState<DeviceMode>('mobile');
  const [leftWidth, setLeftWidth] = useState(40);
  const [rightWidth, setRightWidth] = useState(28);
  const [selectedElement, setSelectedElement] = useState<ElementKey>('body');
  const [elementSettings, setElementSettings] = useState(baseSettings);
  const [lineGap, setLineGap] = useState(1);
  const [background, setBackground] = useState<BackgroundKey>('white');
  const [contentPadding, setContentPadding] = useState(16);
  const [radius, setRadius] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeTheme = themes[themeKey];
  const previewHtml = useMemo(() => decorateHtml(marked.parse(markdown) as string), [markdown]);
  const bodySettings = elementSettings.body;
  const articleStyle = {
    '--theme-color': activeTheme.color,
    '--theme-soft': activeTheme.soft,
    '--article-bg': backgroundMap[background],
    '--article-font-size': `${bodySettings.fontSize}px`,
    '--article-line-height': String(1.75 + lineGap * 0.12),
    '--article-padding': `${contentPadding}px`,
    '--article-radius': `${radius}px`,
    '--body-text': bodySettings.textColor,
    '--h1-size': `${elementSettings.h1.fontSize}px`,
    '--h2-size': `${elementSettings.h2.fontSize}px`,
    '--h3-size': `${elementSettings.h3.fontSize}px`,
    '--h1-bg': elementSettings.h1.backgroundColor,
    '--h2-bg': elementSettings.h2.backgroundColor,
    '--h3-bg': elementSettings.h3.backgroundColor,
    '--h1-color': elementSettings.h1.textColor,
    '--h2-color': elementSettings.h2.textColor,
    '--h3-color': elementSettings.h3.textColor,
    '--h1-radius': `${elementSettings.h1.radius}px`,
    '--h2-radius': `${elementSettings.h2.radius}px`,
    '--h3-radius': `${elementSettings.h3.radius}px`,
    '--h1-align': elementSettings.h1.align,
    '--h2-align': elementSettings.h2.align,
    '--h3-align': elementSettings.h3.align,
    '--code-bg': elementSettings.code.backgroundColor,
    '--code-color': elementSettings.code.textColor,
    '--code-size': `${elementSettings.code.fontSize}px`,
    '--code-radius': `${elementSettings.code.radius}px`,
    '--quote-bg': elementSettings.quote.backgroundColor,
    '--quote-color': elementSettings.quote.textColor,
    '--quote-size': `${elementSettings.quote.fontSize}px`,
    '--quote-radius': `${elementSettings.quote.radius}px`,
    '--list-bg': elementSettings.ul.backgroundColor,
    '--list-color': elementSettings.ul.textColor,
    '--list-size': `${elementSettings.ul.fontSize}px`,
    '--list-radius': `${elementSettings.ul.radius}px`,
    '--ordered-list-bg': elementSettings.ol.backgroundColor,
    '--ordered-list-color': elementSettings.ol.textColor,
    '--ordered-list-size': `${elementSettings.ol.fontSize}px`,
    '--ordered-list-radius': `${elementSettings.ol.radius}px`,
    '--table-bg': elementSettings.table.backgroundColor,
    '--table-color': elementSettings.table.textColor,
    '--table-size': `${elementSettings.table.fontSize}px`,
    '--table-radius': `${elementSettings.table.radius}px`,
    '--image-bg': elementSettings.image.backgroundColor,
    '--image-radius': `${elementSettings.image.radius}px`,
    '--chart-bg': elementSettings.chart.backgroundColor,
    '--chart-color': elementSettings.chart.textColor,
    '--chart-radius': `${elementSettings.chart.radius}px`,
  } as React.CSSProperties;

  const gridStyle = {
    gridTemplateColumns: `${leftWidth}% 8px minmax(360px, 1fr) 8px ${rightWidth}%`,
  };

  function updateElement(patch: Partial<ElementSettings>) {
    setElementSettings((prev) => ({
      ...prev,
      [selectedElement]: { ...prev[selectedElement], ...patch },
    }));
  }

  function chooseTheme(key: ThemeKey) {
    const next = themes[key];
    setThemeKey(key);
    setElementSettings((prev) => ({
      ...prev,
      h1: { ...prev.h1, textColor: next.color, backgroundColor: next.color },
      h2: { ...prev.h2, backgroundColor: next.color },
      h3: { ...prev.h3, textColor: next.color, backgroundColor: next.soft },
      quote: { ...prev.quote, backgroundColor: next.soft },
    }));
  }

  function dragDivider(which: 'left' | 'right', startX: number) {
    const startLeft = leftWidth;
    const startRight = rightWidth;
    const total = window.innerWidth;
    function move(event: MouseEvent) {
      const diff = ((event.clientX - startX) / total) * 100;
      if (which === 'left') {
        setLeftWidth(clamp(startLeft + diff, 24, 52));
      } else {
        setRightWidth(clamp(startRight - diff, 22, 42));
      }
    }
    function up() {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    }
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  }

  async function copyHtml() {
    const html = buildWechatHtml(previewHtml, {
      color: activeTheme.color,
      soft: activeTheme.soft,
      fontSize: bodySettings.fontSize,
      lineHeight: 1.75 + lineGap * 0.12,
      textColor: bodySettings.textColor,
      background: backgroundMap[background],
      padding: contentPadding,
      radius,
    });
    await navigator.clipboard.writeText(html);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <main className="workspace" style={gridStyle}>
      <header className="topbar">
        <h1>公众号主题配色工具</h1>
        <div className="topActions">
          <button>更新日志</button>
          <button>建议反馈</button>
          <button>联系作者</button>
          <span>17</span>
        </div>
      </header>

      <section className="editorPane">
        <PaneHeader icon={<Type size={22} />} title="Markdown 编辑" meta={`${markdown.length} 字符`} />
        <textarea value={markdown} onChange={(event) => setMarkdown(event.target.value)} spellCheck={false} />
      </section>

      <Divider onMouseDown={(x) => dragDivider('left', x)} />

      <section className="previewPane">
        <PaneHeader
          icon={<Smartphone size={22} />}
          title="预览效果"
          action={<DeviceSwitch device={device} setDevice={setDevice} />}
        />
        <div className="previewToolbar">
          <button className={device === 'desktop' ? 'active' : ''} onClick={() => setDevice('desktop')}><Monitor size={18} />电脑视图</button>
          <button className="copyButton small" onClick={copyHtml}><Copy size={18} />{copied ? '已复制' : '复制到公众号'}</button>
        </div>
        <div className={`previewStage ${device}`}>
          <div className="phoneFrame">
            {device === 'mobile' && <div className="phoneStatus"><span>10:30</span><span>5G 100%</span></div>}
            <article
              className={`wechatArticle selected-${selectedElement} h1-style-${elementSettings.h1.style} h2-style-${elementSettings.h2.style} h3-style-${elementSettings.h3.style} code-style-${elementSettings.code.style} ul-style-${elementSettings.ul.style} ol-style-${elementSettings.ol.style} quote-style-${elementSettings.quote.style} table-style-${elementSettings.table.style} image-style-${elementSettings.image.style} chart-style-${elementSettings.chart.style}`}
              style={articleStyle}
              onClick={(event) => {
                const target = event.target as HTMLElement;
                const block = target.closest<HTMLElement>('[data-kind]');
                if (block?.dataset.kind) setSelectedElement(block.dataset.kind as ElementKey);
              }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        </div>
      </section>

      <Divider onMouseDown={(x) => dragDivider('right', x)} />

      <aside className="settingsPane">
        <PaneHeader icon={<Palette size={22} />} title="主题定制" />

        <section className="settingGroup">
          <div className="themeGrid">
            {(Object.entries(themes) as Array<[ThemeKey, Theme]>).map(([key, theme]) => (
              <button key={key} className={themeKey === key ? 'selected' : ''} style={{ '--theme-color': theme.color } as React.CSSProperties} onClick={() => chooseTheme(key)}>
                <i />{theme.name}
              </button>
            ))}
            <button className="customTheme"><i />自定义</button>
          </div>
        </section>

        <ElementTabs selected={selectedElement} onSelect={setSelectedElement} />

        <section className="settingGroup">
          <h2>自定义样式 <span>{elementNames[selectedElement]}</span></h2>
          {selectedElement === 'body' ? (
            <div className="controlCard">
              <Slider label="正文字号大小" value={bodySettings.fontSize} min={12} max={24} onChange={(value) => updateElement({ fontSize: value })} />
              <Slider label="段间距" value={lineGap} min={0} max={4} onChange={setLineGap} />
              <div className="fieldRow">
                <span>内容背景色</span>
                <ColorChoices value={background} onChange={setBackground} />
              </div>
              <Slider label="内容背景间距" value={contentPadding} min={0} max={40} onChange={setContentPadding} />
              <Slider label="内容圆角大小" value={radius} min={0} max={28} onChange={setRadius} />
              <ColorInput label="文字颜色" value={bodySettings.textColor} onChange={(value) => updateElement({ textColor: value })} />
            </div>
          ) : (
            <StyleConfigurator
              element={selectedElement}
              settings={elementSettings[selectedElement]}
              theme={activeTheme}
              onChange={updateElement}
            />
          )}
        </section>
      </aside>
    </main>
  );
}

function StyleConfigurator({ element, settings, theme, onChange }: { element: ElementKey; settings: ElementSettings; theme: Theme; onChange: (patch: Partial<ElementSettings>) => void }) {
  const choices = getStyleChoices(element);
  return (
    <div className="styleDesk">
      {choices.map((label, index) => {
        const selected = settings.style === index;
        return (
          <section
            key={label}
            className={`styleCard ${selected ? 'selected' : ''} ${selected && settings.advanced ? 'expanded' : ''}`}
            onClick={() => onChange({ style: index })}
          >
            <StylePreview element={element} index={index} label={label} theme={theme} />
            {selected && (
              <>
                <div className="styleCardTop">
                  <span>✓ 已选</span>
                  <button onClick={(event) => { event.stopPropagation(); onChange({ advanced: !settings.advanced }); }}>{settings.advanced ? '收起设置 ▲' : '高级设置 ▼'}</button>
                </div>
                {settings.advanced && (
                  <div className="advancedPanel" onClick={(event) => event.stopPropagation()}>
                    <div className="advancedTitle"><b>高级设置</b><button onClick={() => onChange(baseSettings[element])}>重置微调</button></div>
                    <Slider label="字号" value={settings.fontSize} min={12} max={34} onChange={(value) => onChange({ fontSize: value })} />
                    <ColorInput label="文字颜色" value={settings.textColor} onChange={(value) => onChange({ textColor: value })} />
                    <ColorInput label="背景颜色" value={settings.backgroundColor} onChange={(value) => onChange({ backgroundColor: value })} />
                    <Slider label="背景圆角" value={settings.radius} min={0} max={32} onChange={(value) => onChange({ radius: value })} />
                    <div className="alignRow">
                      <span>对齐方式</span>
                      {(['left', 'center', 'right'] as const).map((align) => <button key={align} className={settings.align === align ? 'active' : ''} onClick={() => onChange({ align })}>{align === 'left' ? '左' : align === 'center' ? '居中' : '右'}</button>)}
                    </div>
                    {(element === 'ul' || element === 'ol') && (
                      <div className="markerRow">
                        <span>图标样式</span>
                        {listStyles.map((item) => <button key={item} className={settings.marker === item ? 'active' : ''} onClick={() => onChange({ marker: item })}>{item}</button>)}
                      </div>
                    )}
                    {element === 'code' && (
                      <div className="markerRow">
                        <span>代码语言</span>
                        {['Markdown', 'JavaScript', 'Java', 'Prompt'].map((item) => <button key={item} className={settings.marker === item ? 'active' : ''} onClick={() => onChange({ marker: item })}>{item}</button>)}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

function StylePreview({ element, index, label, theme }: { element: ElementKey; index: number; label: string; theme: Theme }) {
  const style = { '--theme-color': theme.color, '--theme-soft': theme.soft } as React.CSSProperties;
  if (element === 'h1' || element === 'h2' || element === 'h3') {
    return <div className={`stylePreview titleDemo titleDemo-${index}`} style={style}><strong>{label}</strong></div>;
  }
  if (element === 'code') {
    return <div className={`stylePreview codeDemo codeDemo-${index}`} style={style}><i /><i /><i /><code># 一级标题<br />## 二级标题<br />### 三级标题</code></div>;
  }
  if (element === 'ul') {
    return <div className={`stylePreview listDemo listDemo-${index}`} style={style}><span>• 粗体：强调文字</span><span>• 斜体：补充说明</span><span>• 删除线：旧内容</span></div>;
  }
  if (element === 'ol') {
    return <div className={`stylePreview listDemo listDemo-${index}`} style={style}><span>1. 有序列表项 1</span><span>2. 有序列表项 2</span><span>3. 有序列表项 3</span></div>;
  }
  if (element === 'quote') {
    return <div className={`stylePreview quoteDemo quoteDemo-${index}`} style={style}>这是一个引用</div>;
  }
  if (element === 'table') {
    return <div className={`stylePreview tableDemo tableDemo-${index}`} style={style}><span>项目人员</span><span>年龄</span><span>微信号</span></div>;
  }
  return <div className={`stylePreview titleDemo titleDemo-${index}`} style={style}><strong>{label}</strong></div>;
}

function DeviceSwitch({ device, setDevice }: { device: DeviceMode; setDevice: (device: DeviceMode) => void }) {
  return (
    <div className="deviceSwitch">
      <button className={device === 'desktop' ? 'active' : ''} onClick={() => setDevice('desktop')}><Monitor size={18} />电脑视图</button>
      <button className={device === 'mobile' ? 'active' : ''} onClick={() => setDevice('mobile')}><Smartphone size={18} />手机</button>
    </div>
  );
}

function ElementTabs({ selected, onSelect }: { selected: ElementKey; onSelect: (value: ElementKey) => void }) {
  const keys: ElementKey[] = ['body', 'h1', 'h2', 'h3', 'code', 'ul', 'ol', 'quote', 'table', 'image', 'chart'];
  return (
    <section className="elementTabs">
      {keys.map((key) => (
        <button key={key} className={selected === key ? 'active' : ''} onClick={() => onSelect(key)}>
          {elementIcons[key]}{elementNames[key]}
        </button>
      ))}
    </section>
  );
}

function PaneHeader({ icon, title, meta, action }: { icon: React.ReactNode; title: string; meta?: string; action?: React.ReactNode }) {
  return (
    <div className="paneHeader">
      <div className="paneTitle">{icon}<strong>{title}</strong></div>
      {meta && <span>{meta}</span>}
      {action}
    </div>
  );
}

function Divider({ onMouseDown }: { onMouseDown: (x: number) => void }) {
  return <div className="divider" onMouseDown={(event) => onMouseDown(event.clientX)} />;
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="fieldRow">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <output>{value}</output>
    </label>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="fieldRow">
      <span>{label}</span>
      <input className="rangeSpacer" aria-hidden readOnly />
      <input className="colorInput" type="color" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function ColorChoices({ value, onChange }: { value: BackgroundKey; onChange: (value: BackgroundKey) => void }) {
  return <div className="backgroundChoices">{(Object.entries(backgroundMap) as Array<[BackgroundKey, string]>).map(([key, color]) => <button key={key} className={value === key ? 'active' : ''} style={{ background: color }} onClick={() => onChange(key)} />)}</div>;
}

function getStyleChoices(element: ElementKey) {
  if (element === 'h1' || element === 'h2' || element === 'h3') return titleStyles;
  if (element === 'code') return codeStyles;
  if (element === 'ul' || element === 'ol') return listStyles;
  if (element === 'image') return imageStyles;
  if (element === 'table') return ['清爽表格', '主题表头', '卡片表格'];
  if (element === 'quote') return ['左线引用', '卡片引用', '引号引用'];
  if (element === 'chart') return ['流程卡片', '图表容器', '公众号图片位'];
  return genericStyles;
}

function decorateHtml(html: string) {
  const withMermaid = html.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (_, code: string) => {
    return `<section data-kind="chart" class="mermaidPreview"><b>Mermaid 图表</b><pre>${code}</pre></section>`;
  });
  return withMermaid
    .replace(/<h1>/g, '<h1 data-kind="h1">')
    .replace(/<h2>/g, '<h2 data-kind="h2">')
    .replace(/<h3>/g, '<h3 data-kind="h3">')
    .replace(/<p>/g, '<p data-kind="body">')
    .replace(/<pre>/g, '<pre data-kind="code">')
    .replace(/<ul>/g, '<ul data-kind="ul">')
    .replace(/<ol>/g, '<ol data-kind="ol">')
    .replace(/<blockquote>/g, '<blockquote data-kind="quote">')
    .replace(/<table>/g, '<table data-kind="table">')
    .replace(/<img /g, '<img data-kind="image" ');
}

function buildWechatHtml(html: string, options: { color: string; soft: string; fontSize: number; lineHeight: number; textColor: string; background: string; padding: number; radius: number }) {
  return html
    .replace(/\sdata-kind="[^"]*"/g, '')
    .replace(/\sclass="[^"]*"/g, '')
    .replace(/<section/g, `<section style="margin:20px 0;padding:16px;border-radius:${options.radius}px;background:${options.soft};color:${options.textColor};"`)
    .replace(/<h1>/g, `<h1 style="margin:0 0 24px;padding:18px 8px;border-bottom:4px solid ${options.color};color:${options.color};font-size:28px;line-height:1.35;text-align:center;">`)
    .replace(/<h2>/g, `<h2 style="margin:32px 0 18px;padding:16px 18px;border-radius:8px;background:${options.color};color:#ffffff;font-size:22px;line-height:1.45;text-align:center;">`)
    .replace(/<h3>/g, `<h3 style="margin:28px 0 14px;padding:12px 16px;border-left:6px solid ${options.color};border-radius:8px;background:${options.soft};color:${options.color};font-size:19px;line-height:1.5;">`)
    .replace(/<p>/g, `<p style="margin:18px 0;color:${options.textColor};font-size:${options.fontSize}px;line-height:${options.lineHeight};">`)
    .replace(/<strong>/g, `<strong style="color:${options.color};font-weight:700;">`)
    .replace(/<blockquote>/g, `<blockquote style="margin:22px 0;padding:14px 16px;border-left:5px solid ${options.color};border-radius:8px;background:${options.soft};color:${options.textColor};">`)
    .replace(/<ul>/g, `<ul style="margin:22px 0;padding:16px 22px 16px 38px;border-radius:10px;background:${options.background};color:${options.textColor};">`)
    .replace(/<ol>/g, `<ol style="margin:22px 0;padding:16px 22px 16px 42px;border-radius:10px;background:${options.background};color:${options.textColor};">`)
    .replace(/<pre>/g, `<pre style="margin:22px 0;padding:18px;border-radius:12px;background:#151b22;color:#fa8c16;font-size:14px;line-height:1.7;white-space:pre-wrap;">`)
    .replace(/<table>/g, `<table style="width:100%;margin:22px 0;border-collapse:collapse;color:${options.textColor};font-size:14px;">`)
    .replace(/<th>/g, `<th style="border:1px solid #d9e1ec;padding:10px 12px;background:${options.soft};color:${options.color};text-align:left;">`)
    .replace(/<td>/g, `<td style="border:1px solid #d9e1ec;padding:10px 12px;text-align:left;">`)
    .replace(/<img /g, `<img style="max-width:100%;display:block;margin:22px auto;border-radius:10px;" `);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
