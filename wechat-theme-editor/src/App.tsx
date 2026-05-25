import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Bold, CheckCircle2, ChevronDown, Clock3, Copy, FileCode2, Image, Italic, LayoutDashboard, Library, Link2, List, ListOrdered, Loader2, LogIn, LogOut, Minus, Monitor, Palette, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Pilcrow, Plus, Quote, Save, Send, Settings, Smartphone, Table2, Trash2, Type, User, Wand2 } from 'lucide-react';
import { marked } from 'marked';
import mermaid from 'mermaid';
import { apiDelete, apiGet, apiPost, apiPostForm } from './api';

const StyleLearningPage = lazy(() => import('./pages/StyleLearningPage').then((module) => ({ default: module.StyleLearningPage })));

type PresetThemeKey = 'red' | 'blue' | 'orange' | 'purple' | 'pink' | 'green' | 'jade' | 'gold';
type ThemeKey = PresetThemeKey | 'custom';
type DeviceMode = 'desktop' | 'mobile';
type BackgroundKey = 'white' | 'warm' | 'pink' | 'border';
type ElementKey = 'body' | 'h1' | 'h2' | 'h3' | 'code' | 'ul' | 'ol' | 'quote' | 'table' | 'image' | 'chart' | 'link';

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

type WechatCopyOptions = {
  color: string;
  soft: string;
  fontSize: number;
  lineHeight: number;
  textColor: string;
  background: string;
  padding: number;
  radius: number;
  elements: Record<ElementKey, ElementSettings>;
  codeHighlight: boolean;
};

type SelectionBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type LoginUser = {
  token: string;
  id: number;
  username: string;
  displayName: string;
  role: string;
};

type AuthMode = 'login' | 'register';

type AuthForm = {
  username: string;
  password: string;
  displayName: string;
};

type ArticleTemplate = {
  id: string;
  userId?: number;
  name: string;
  description?: string;
  theme: Record<string, unknown>;
  settings: Record<string, unknown>;
  defaultTemplate: boolean;
  updatedAt: string;
};

type WechatAccountConfig = {
  id: string;
  userId?: number;
  name: string;
  appId: string;
  hasSecret: boolean;
  author: string;
  defaultThumbMediaId: string;
};

type SavedArticle = {
  id: string;
  userId?: number;
  title: string;
  digest: string;
  markdown: string;
  status: string;
  author: string;
  templateId: string;
  accountId: string;
  styleTemplateId: string;
  updatedAt: string;
};

type DashboardStats = {
  articleCount: number;
  draftCount: number;
  publishedCount: number;
  accountCount: number;
  templateCount: number;
};

type PublishRecord = {
  id: string;
  userId?: number;
  articleId: string;
  title: string;
  accountId: string;
  templateId: string;
  status: string;
  draftMediaId: string;
  message: string;
  createdAt: string;
};

type PublishDraftResult = {
  recordId: string;
  mediaId: string;
  status: string;
  message: string;
};

type CoverMaterialResult = {
  mediaId: string;
  accountId: string;
};

type AppRoute = 'dashboard' | 'editor' | 'style-learning' | 'articles' | 'templates' | 'accounts' | 'publish-records';

type SavedStyleSettings = {
  themeKey?: ThemeKey;
  customColor?: string;
  elements?: Record<ElementKey, ElementSettings>;
  lineGap?: number;
  background?: BackgroundKey;
  contentPadding?: number;
  radius?: number;
  codeHighlight?: boolean;
  copyOptions?: WechatCopyOptions;
  version?: number;
};

type MermaidRenderTheme = {
  color: string;
  soft: string;
  textColor: string;
  background: string;
};

const themes: Record<PresetThemeKey, Theme> = {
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
  link: '链接',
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
  link: <Link2 size={18} />,
};

const baseSettings: Record<ElementKey, ElementSettings> = {
  body: { style: 0, advanced: false, fontSize: 15, textColor: '#303847', backgroundColor: '#ffffff', radius: 0, align: 'left', marker: 'default' },
  h1: { style: 3, advanced: false, fontSize: 24, textColor: '#ffffff', backgroundColor: '#f47b20', radius: 12, align: 'center', marker: 'default' },
  h2: { style: 2, advanced: false, fontSize: 20, textColor: '#f47b20', backgroundColor: '#fff1e6', radius: 12, align: 'left', marker: 'default' },
  h3: { style: 2, advanced: false, fontSize: 16, textColor: '#f47b20', backgroundColor: '#fff1e6', radius: 10, align: 'left', marker: 'default' },
  code: { style: 0, advanced: false, fontSize: 13, textColor: '#fa8c16', backgroundColor: '#151b22', radius: 12, align: 'left', marker: 'mac' },
  ul: { style: 3, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff7ef', radius: 12, align: 'left', marker: '对勾' },
  ol: { style: 1, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff7ef', radius: 12, align: 'left', marker: '实心圆圈' },
  quote: { style: 1, advanced: false, fontSize: 14, textColor: '#4b5565', backgroundColor: '#fff7ef', radius: 12, align: 'left', marker: 'default' },
  table: { style: 2, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff7ef', radius: 12, align: 'center', marker: 'default' },
  image: { style: 1, advanced: false, fontSize: 14, textColor: '#303847', backgroundColor: '#fff7ef', radius: 8, align: 'center', marker: 'default' },
  chart: { style: 0, advanced: false, fontSize: 14, textColor: '#f47b20', backgroundColor: '#fff7ef', radius: 12, align: 'center', marker: 'default' },
  link: { style: 0, advanced: false, fontSize: 14, textColor: '#c75f3d', backgroundColor: '#c75f3d', radius: 0, align: 'left', marker: 'underline' },
};

const titleStyles = ['背景+下划线效果', '马克笔高亮效果', '圆角卡片效果', '主题标题效果', '单下划线效果'];
const codeStyles = ['深色 Mac 风格', '浅色卡片', '提示词块'];
const listStyles = ['默认', '实心圆圈', '空心圆圈', '对勾', '星标'];
const imageStyles = ['圆角图片', '相框图片', '投影图片'];
const linkStyles = ['橙色下划线', '主题色链接', '无下划线'];
const genericStyles = ['默认样式', '边框卡片', '柔和背景'];

const navItems: Array<{ route: AppRoute; hash: string; label: string; icon: React.ReactNode }> = [
  { route: 'dashboard', hash: '#/', label: '工作台', icon: <LayoutDashboard size={18} /> },
  { route: 'style-learning', hash: '#/style-learning', label: '样式学习', icon: <Wand2 size={18} /> },
  { route: 'editor', hash: '#/editor', label: '排版编辑', icon: <Palette size={18} /> },
  { route: 'articles', hash: '#/articles', label: '文章库', icon: <Library size={18} /> },
  { route: 'templates', hash: '#/templates', label: '模板中心', icon: <FileCode2 size={18} /> },
  { route: 'accounts', hash: '#/accounts', label: '公众号配置', icon: <Settings size={18} /> },
  { route: 'publish-records', hash: '#/publish-records', label: '发布记录', icon: <Clock3 size={18} /> },
];

const defaultWechatCoverPath = '/assets/default-wechat-cover-wide.png';
const mobilePreviewMinWidth = 423;
const previewDesktopRatio = 1.7;
const settingsMinWidth = 380;
const settingsCollapsedWidth = 64;
const editorMinWidth = 80;
const dividerWidth = 8;

const initialMarkdown = `<!-- ~~[\`![#]()\`](url)~~ -->

# 链式编辑器是什么？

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

以上代码将渲染出一组层次分明的标题，使你的内容井井有条。

### 2. 段落与换行：自然流畅

Markdown 中的段落就是一行接一行的文本。要创建新段落，只需在两行文本之间空一行。

### 3. 字体样式：强调你的文字

- **粗体**：用两个星号或下划线包裹文字，如 \`**粗体**\` 或 \`__粗体__\`。
- _斜体_：用一个星号或下划线包裹文字，如 \`*斜体*\` 或 \`_斜体_\`。
- ~~删除线~~：用两个波浪线包裹文字，如 \`~~删除线~~\`。

---

### 4. 列表：整洁有序

- **无序列表**：用 \`-\` 或 \`+\` 加空格开始一行。
- **有序列表**：使用数字加点号（\`1.\`）开始一行。

在列表中嵌套其他内容？只需缩进即可实现嵌套效果。

**有序列表**

1. 有序列表项 1
2. 有序列表项 2
3. 有序列表项 3

---

### 5. 图片：丰富内容

- **图片**：和链接类似，只需在前面加上 \`!\`，如 \`![描述文本](图片链接)\`。
![](https://pub-e0d15de14dd443999b745f73c24cc129.r2.dev/uploads/1758521621096-%E6%A1%8C%E9%9D%A2%E6%89%8B%E5%8A%9Elogo.jpg)

轻松实现富媒体内容展示！

---

### 6. 引用：引用名言或引人深思的句子

使用 \`>\` 来创建引用，只需在文本前面加上它。多层引用？在前一层 \`>\` 后再加一个就行。

> 这是一个引用
>
> > 这是一个嵌套引用

这让你的引用更加富有层次感。如果想要突出关键词，可以使用==双等号==，让人记住重点内容。

---

### 7. 代码块：展示你的代码

- **行内代码**：用反引号包裹，如 \`code\`。
- **代码块**：用三个反引号包裹，并指定语言，如\`js\`：

\`\`\`javascript
console.log("Hello, 链式编辑器");
console.log("Hello, 链式编辑器");
\`\`\`

语法高亮让你的代码更易读。提示词也可以使用代码块

\`\`\`markdown
给ai的提示词，需要指定语言为 md，才会换行。
\`\`\`

---

### 8. 表格：清晰展示数据

Markdown 支持简单的表格，用 \`|\` 和 \`-\` 分隔单元格和表头。

|项目人员|年龄|微信号|
|--|--|--|
| \`张三\` |18|YLB0109|
| \`李四\` |20|yq2419731931|
| \`王五\` |22|thinkasany|

这样的表格让数据展示更为清爽！

---

## Markdown 进阶技巧

### 1. LaTeX 公式：完美展示数学表达式

Markdown 允许嵌入 LaTeX 语法展示数学公式：

- **行内公式**：用 \`$\` 包裹公式，如 $E = mc^2$。
- **块级公式**：用 \`$$\` 包裹公式，如：

\`\`\`markdown
$$
\\sum_{i=1}^n i = \\frac{n(n+1)}{2}
$$
\`\`\`

效果：
$$
\\sum_{i=1}^n i = \\frac{n(n+1)}{2}
$$

---

### 2. Mermaid 流程图：可视化流程

Mermaid 是强大的可视化工具，可以在 Markdown 中创建流程图、时序图等。

**流程图**

\`\`\`mermaid
graph LR
  A[GraphCommand] --> B[update]
  A --> C[goto]
  A --> D[send]

  B --> B1[更新状态]
  C --> C1[流程控制]
  D --> D1[消息传递]
\`\`\`

---

**饼状图**

\`\`\`mermaid
pie title Pets adopted by volunteers
    "Dogs" : 386
    "Cats" : 85
    "Rats" : 15
\`\`\`

> 更多用法，参见：[Mermaid 官方文档](https://mermaid.js.org/intro/getting-started.html)。

---

## 结语

链式编辑器兼容了全量的markdown语法，可以直接复制 deepseek 等ai大模型的回答，直接转成美观的知识卡片。

### 推荐阅读

- [新手小白，两周时间，学会用cursor+cloudflare做AI网站](https://flowus.cn/maolai/share/0e01031d-6673-451e-818f-d00d9edccefe?code=YZKEEV)
- [AI提示词-学习手册](https://flowus.cn/maolai/share/df24506e-ea60-4c76-8ec8-cc7ac7acc953?code=YZKEEV)`;

export function App() {
  const [route, setRoute] = useState(window.location.hash);
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [currentArticleId, setCurrentArticleId] = useState('');
  const [themeKey, setThemeKey] = useState<ThemeKey>('orange');
  const [customColor, setCustomColor] = useState('#64748b');
  const [device, setDevice] = useState<DeviceMode>('mobile');
  const [leftWidth, setLeftWidth] = useState(40);
  const [rightWidth, setRightWidth] = useState(28);
  const [settingsCollapsed, setSettingsCollapsed] = useState(true);
  const [mobilePreviewWidth, setMobilePreviewWidth] = useState(mobilePreviewMinWidth);
  const [desktopPreviewWidth, setDesktopPreviewWidth] = useState(Math.round(mobilePreviewMinWidth * previewDesktopRatio));
  const [selectedElement, setSelectedElement] = useState<ElementKey>('body');
  const [elementSettings, setElementSettings] = useState(baseSettings);
  const [lineGap, setLineGap] = useState(1);
  const [background, setBackground] = useState<BackgroundKey>('white');
  const [contentPadding, setContentPadding] = useState(16);
  const [radius, setRadius] = useState(0);
  const [codeHighlight, setCodeHighlight] = useState(true);
  const [copied, setCopied] = useState(false);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [user, setUser] = useState<LoginUser | null>(() => readStoredUser());
  const [loginOpen, setLoginOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loginForm, setLoginForm] = useState<AuthForm>({ username: 'admin', password: 'admin123', displayName: '' });
  const [loginLoading, setLoginLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [templates, setTemplates] = useState<ArticleTemplate[]>([]);
  const [accounts, setAccounts] = useState<WechatAccountConfig[]>([]);
  const [articles, setArticles] = useState<SavedArticle[]>([]);
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [publishRecords, setPublishRecords] = useState<PublishRecord[]>([]);
  const [templateName, setTemplateName] = useState('我的排版模板');
  const [saveThemeOpen, setSaveThemeOpen] = useState(false);
  const [saveThemeForm, setSaveThemeForm] = useState({ name: '我的排版主题', description: '' });
  const [saveThemeLoading, setSaveThemeLoading] = useState(false);
  const [accountForm, setAccountForm] = useState({ id: '', name: '我的公众号', appId: '', appSecret: '', author: '', defaultThumbMediaId: '' });
  const [articleMeta, setArticleMeta] = useState({ title: '未命名文章', digest: '', author: '' });
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [globalAction, setGlobalAction] = useState('');
  const [sideNavCollapsed, setSideNavCollapsed] = useState(true);
  const copySourceRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const editorWorkspaceRef = useRef<HTMLElement>(null);
  const customColorInputRef = useRef<HTMLInputElement>(null);
  const customTheme = useMemo<Theme>(() => ({
    name: '自定义',
    color: customColor,
    soft: mixHex(customColor, '#ffffff', 0.08),
  }), [customColor]);
  const activeTheme = themeKey === 'custom' ? customTheme : themes[themeKey];
  const bodySettings = elementSettings.body;
  const appRoute = getAppRoute(route);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'base',
      themeVariables: {
        primaryColor: activeTheme.soft,
        primaryTextColor: bodySettings.textColor,
        primaryBorderColor: activeTheme.color,
        lineColor: activeTheme.color,
        secondaryColor: '#ffffff',
        tertiaryColor: backgroundMap[background],
        fontFamily: 'Inter, PingFang SC, Microsoft YaHei, Arial, sans-serif',
      },
    });
  }, [activeTheme.color, activeTheme.soft, background, bodySettings.textColor]);

  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useEffect(() => {
    if (profileOpen && user) {
      void loadProfileData();
    }
  }, [profileOpen, user]);

  useEffect(() => {
    void loadWorkspaceData();
  }, []);

  useEffect(() => {
    if (appRoute !== 'editor') {
      setSelectionBox(null);
    }
  }, [appRoute]);

  useEffect(() => {
    const defaultTemplate = templates.find((template) => template.defaultTemplate) || templates[0];
    if (defaultTemplate && !selectedTemplateId) {
      setSelectedTemplateId(defaultTemplate.id);
    }
  }, [selectedTemplateId, templates]);

  useEffect(() => {
    const firstAccount = accounts[0];
    if (firstAccount && !selectedAccountId) {
      setSelectedAccountId(firstAccount.id);
      setAccountForm({
        id: firstAccount.id,
        name: firstAccount.name,
        appId: firstAccount.appId,
        appSecret: '',
        author: firstAccount.author,
        defaultThumbMediaId: firstAccount.defaultThumbMediaId,
      });
    }
  }, [accounts, selectedAccountId]);

  function navigateTo(nextRoute: string) {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
  }

  async function handleAuthSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setProfileMessage('');
    try {
      const path = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body = authMode === 'register'
        ? loginForm
        : { username: loginForm.username, password: loginForm.password };
      const nextUser = await apiPost<LoginUser>(path, body);
      setUser(nextUser);
      localStorage.setItem('wechat_theme_user', JSON.stringify(nextUser));
      setLoginOpen(false);
      setProfileOpen(true);
      setProfileMessage(authMode === 'register' ? '注册成功，已进入个人主页。' : '登录成功，已进入个人主页。');
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : authMode === 'register' ? '注册失败' : '登录失败');
    } finally {
      setLoginLoading(false);
    }
  }

  function logout() {
    setUser(null);
    setProfileOpen(false);
    localStorage.removeItem('wechat_theme_user');
    setProfileMessage('已退出登录。');
  }

  async function loadProfileData() {
    setProfileLoading(true);
    try {
      const [templateRows, accountRows, articleRows] = await Promise.all([
        apiGet<ArticleTemplate[]>(templateListPath()),
        apiGet<WechatAccountConfig[]>(accountListPath()),
        apiGet<SavedArticle[]>(articleListPath()),
      ]);
      setTemplates(templateRows);
      setAccounts(accountRows);
      setArticles(articleRows);
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '个人主页数据加载失败');
    } finally {
      setProfileLoading(false);
    }
  }

  async function loadWorkspaceData() {
    try {
      const [stats, templateRows, accountRows, articleRows, recordRows] = await Promise.all([
        apiGet<DashboardStats>(dashboardPath()),
        apiGet<ArticleTemplate[]>(templateListPath()),
        apiGet<WechatAccountConfig[]>(accountListPath()),
        apiGet<SavedArticle[]>(articleListPath()),
        apiGet<PublishRecord[]>(publishRecordListPath()),
      ]);
      setDashboard(stats);
      setTemplates(templateRows);
      setAccounts(accountRows);
      setArticles(articleRows);
      setPublishRecords(recordRows);
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '工作台数据加载失败');
    }
  }

  function templateListPath() {
    return `/api/templates?userId=${encodeURIComponent(currentUserId())}`;
  }

  function accountListPath() {
    return `/api/accounts?userId=${encodeURIComponent(currentUserId())}`;
  }

  function articleListPath(keyword = '') {
    const params = new URLSearchParams({ userId: String(currentUserId()) });
    if (keyword.trim()) params.set('keyword', keyword.trim());
    return `/api/articles?${params.toString()}`;
  }

  function dashboardPath() {
    return `/api/dashboard?userId=${encodeURIComponent(currentUserId())}`;
  }

  function publishRecordListPath() {
    return `/api/drafts/records?userId=${encodeURIComponent(currentUserId())}`;
  }

  function currentUserId() {
    return user?.id || 1;
  }

  function buildTemplatePayload(name: string, description = '', defaultTemplate = false, id = '') {
    return {
      id,
      userId: currentUserId(),
      name: name.trim(),
      description: description.trim(),
      theme: {
        key: themeKey,
        color: activeTheme.color,
        soft: activeTheme.soft,
        customColor,
      },
      settings: {
        ...styleSettings,
        savedFrom: 'layout-editor',
      },
      defaultTemplate,
    };
  }

  async function saveCurrentTemplate(defaultTemplate = false) {
    if (!user) {
      setLoginOpen(true);
      setProfileMessage('请先登录后再保存模板。');
      return;
    }
    setGlobalAction(defaultTemplate ? 'defaultTemplate' : 'template');
    setProfileMessage('');
    try {
      const saved = await apiPost<ArticleTemplate>('/api/templates', buildTemplatePayload(
        templateName.trim() || '我的排版模板',
        '',
        defaultTemplate,
        defaultTemplate ? selectedTemplateId : ''
      ));
      setSelectedTemplateId(saved.id);
      setTemplateName(saved.name);
      setProfileMessage(defaultTemplate ? '默认模板已更新。' : '当前排版参数已保存为模板。');
      await loadProfileData();
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : defaultTemplate ? '默认模板设置失败' : '模板保存失败');
    } finally {
      setGlobalAction('');
    }
  }

  async function saveCurrentTheme() {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    if (!saveThemeForm.name.trim()) {
      setProfileMessage('主题名称不能为空。');
      return;
    }
    setSaveThemeLoading(true);
    setProfileMessage('');
    try {
      const saved = await apiPost<ArticleTemplate>('/api/templates', buildTemplatePayload(
        saveThemeForm.name,
        saveThemeForm.description,
        false
      ));
      setSelectedTemplateId(saved.id);
      setTemplateName(saved.name);
      setSaveThemeOpen(false);
      setSaveThemeForm({ name: '我的排版主题', description: '' });
      setProfileMessage(`主题已保存：${saved.name}`);
      await loadProfileData();
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '主题保存失败');
    } finally {
      setSaveThemeLoading(false);
    }
  }

  function resetAccountForm() {
    setSelectedAccountId('');
    setAccountForm({ id: '', name: '我的公众号', appId: '', appSecret: '', author: user?.displayName || user?.username || '', defaultThumbMediaId: '' });
    setProfileMessage('已切换到新增公众号配置。');
  }

  function applySavedTemplate(template: ArticleTemplate) {
    const settings = template.settings as SavedStyleSettings;
    const snapshot = isWechatCopyOptions(settings.copyOptions) ? settings.copyOptions : null;
    if (isThemeKey(settings.themeKey)) setThemeKey(settings.themeKey);
    else if (snapshot) {
      setThemeKey('custom');
      setCustomColor(snapshot.color);
    }
    if (typeof settings.customColor === 'string') setCustomColor(settings.customColor);
    if (isElementSettingsRecord(settings.elements)) setElementSettings(cloneElementSettings(settings.elements));
    else if (snapshot && isElementSettingsRecord(snapshot.elements)) setElementSettings(cloneElementSettings(snapshot.elements));
    if (typeof settings.lineGap === 'number') setLineGap(settings.lineGap);
    else if (snapshot) setLineGap(Math.max(0, Math.round((snapshot.lineHeight - 1.75) / 0.12)));
    if (isBackgroundKey(settings.background)) setBackground(settings.background);
    if (typeof settings.contentPadding === 'number') setContentPadding(settings.contentPadding);
    else if (snapshot) setContentPadding(snapshot.padding);
    if (typeof settings.radius === 'number') setRadius(settings.radius);
    else if (snapshot) setRadius(snapshot.radius);
    if (typeof settings.codeHighlight === 'boolean') setCodeHighlight(settings.codeHighlight);
    else if (snapshot) setCodeHighlight(snapshot.codeHighlight);
    setSelectedTemplateId(template.id);
    setTemplateName(template.name);
    setProfileMessage(`已应用模板：${template.name}`);
  }

  async function saveAccount() {
    if (!user) {
      setLoginOpen(true);
      setProfileMessage('请先登录后再保存公众号配置。');
      return;
    }
    setGlobalAction('account');
    setProfileMessage('');
    try {
      const saved = await apiPost<WechatAccountConfig>('/api/accounts', {
        ...accountForm,
        userId: currentUserId(),
      });
      setSelectedAccountId(saved.id);
      setAccountForm({
        id: saved.id,
        name: saved.name,
        appId: saved.appId,
        appSecret: '',
        author: saved.author,
        defaultThumbMediaId: saved.defaultThumbMediaId,
      });
      setProfileMessage('公众号配置已保存，可用于自动推送草稿箱。');
      await loadProfileData();
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '公众号配置保存失败');
    } finally {
      setGlobalAction('');
    }
  }

  async function uploadAccountCover(file: File) {
    if (!user) {
      setLoginOpen(true);
      setProfileMessage('请先登录后再上传封面。');
      return;
    }
    if (!accountForm.id) {
      setProfileMessage('请先保存公众号配置，再上传默认封面。');
      return;
    }
    setGlobalAction('cover');
    setProfileMessage('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await apiPostForm<CoverMaterialResult>(`/api/accounts/${accountForm.id}/cover-material?userId=${encodeURIComponent(currentUserId())}`, formData);
      setAccountForm({ ...accountForm, defaultThumbMediaId: result.mediaId });
      setProfileMessage('默认封面已上传到微信永久素材。');
      await loadProfileData();
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '封面上传失败');
    } finally {
      setGlobalAction('');
    }
  }

  async function saveArticleDraft() {
    if (!user) {
      setLoginOpen(true);
      setProfileMessage('请先登录后再暂存文章。');
      return;
    }
    setGlobalAction('article');
    setProfileMessage('');
    try {
      const title = articleMeta.title.trim() || inferTitle(markdown);
      const saved = await apiPost<SavedArticle>('/api/articles', {
        id: currentArticleId,
        userId: currentUserId(),
        title,
        digest: articleMeta.digest,
        markdown,
        status: 'DRAFT',
        author: articleMeta.author || user.displayName || user.username,
        templateId: selectedTemplateId,
        accountId: selectedAccountId,
        sourceUrl: '',
        styleTemplateId: selectedTemplateId,
      });
      setCurrentArticleId(saved.id);
      setArticleMeta({ title: saved.title, digest: saved.digest, author: saved.author });
      setProfileMessage('文章已保存到暂存列表。');
      await loadProfileData();
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '文章暂存失败');
    } finally {
      setGlobalAction('');
    }
  }

  async function deleteArticle(article: SavedArticle) {
    if (!window.confirm(`确定删除文章“${article.title}”吗？`)) return;
    setProfileMessage('');
    try {
      await apiDelete(`/api/articles/${article.id}`);
      if (currentArticleId === article.id) setCurrentArticleId('');
      setProfileMessage('文章已删除。');
      await loadWorkspaceData();
      await loadProfileData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '文章删除失败');
    }
  }

  async function deleteTemplate(template: ArticleTemplate) {
    if (!window.confirm(`确定删除模板“${template.name}”吗？`)) return;
    setProfileMessage('');
    try {
      await apiDelete(`/api/templates/${template.id}`);
      if (selectedTemplateId === template.id) setSelectedTemplateId('');
      setProfileMessage('模板已删除。');
      await loadWorkspaceData();
      await loadProfileData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '模板删除失败');
    }
  }

  async function deleteAccount(account: WechatAccountConfig) {
    if (!window.confirm(`确定删除公众号配置“${account.name}”吗？`)) return;
    setProfileMessage('');
    try {
      await apiDelete(`/api/accounts/${account.id}`);
      if (selectedAccountId === account.id) resetAccountForm();
      setProfileMessage('公众号配置已删除。');
      await loadWorkspaceData();
      await loadProfileData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '公众号配置删除失败');
    }
  }

  async function deletePublishRecord(record: PublishRecord) {
    if (!window.confirm(`确定删除发布记录“${record.title}”吗？`)) return;
    setProfileMessage('');
    try {
      await apiDelete(`/api/drafts/records/${record.id}`);
      setProfileMessage('发布记录已删除。');
      await loadWorkspaceData();
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '发布记录删除失败');
    }
  }

  function applyArticleToEditor(article: SavedArticle) {
    setCurrentArticleId(article.id);
    setMarkdown(article.markdown);
    setArticleMeta({ title: article.title, digest: article.digest, author: article.author });
    setSelectedTemplateId(article.styleTemplateId || article.templateId);
    setSelectedAccountId(article.accountId);
  }

  function loadArticle(article: SavedArticle) {
    applyArticleToEditor(article);
    setProfileOpen(false);
    navigateTo(`#/editor?articleId=${encodeURIComponent(article.id)}`);
  }

  useEffect(() => {
    if (appRoute !== 'editor') return;
    const articleId = getEditorArticleId(route);
    if (!articleId || articleId === currentArticleId) return;
    const cachedArticle = articles.find((article) => article.id === articleId);
    if (cachedArticle) {
      applyArticleToEditor(cachedArticle);
      return;
    }
    let cancelled = false;
    apiGet<SavedArticle>(`/api/articles/${encodeURIComponent(articleId)}`)
      .then((article) => {
        if (!cancelled) applyArticleToEditor(article);
      })
      .catch((error) => {
        if (!cancelled) setProfileMessage(error instanceof Error ? error.message : '文章内容回显失败');
      });
    return () => {
      cancelled = true;
    };
  }, [appRoute, articles, currentArticleId, route]);

  async function publishArticle(article: SavedArticle, template?: ArticleTemplate): Promise<PublishDraftResult> {
    if (!user) {
      setLoginOpen(true);
      throw new Error('请先登录');
    }
    setProfileMessage('');
    const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
    const contentHtml = renderArticleWithTemplate(article.markdown, template);
    const result = await apiPost<PublishDraftResult>(`/api/articles/${article.id}/publish`, {
      userId: currentUserId(),
      accountId: article.accountId || selectedAccountId,
      templateId,
      thumbMediaId: '',
      contentHtml,
    });
    setProfileMessage(buildPublishMessage(result, article.title));
    await loadWorkspaceData();
    return result;
  }

  const previewHtml = useMemo(() => decorateHtml(marked.parse(markdown) as string), [markdown]);

  const previewColumnWidth = device === 'mobile' ? mobilePreviewWidth : desktopPreviewWidth;
  const gridStyle = {
    gridTemplateColumns: settingsCollapsed
      ? `minmax(${editorMinWidth}px, ${leftWidth}fr) ${dividerWidth}px ${previewColumnWidth}px 0 ${settingsCollapsedWidth}px`
      : `minmax(${editorMinWidth}px, ${leftWidth}fr) ${dividerWidth}px ${previewColumnWidth}px ${dividerWidth}px minmax(${settingsMinWidth}px, ${rightWidth}fr)`,
  };

  const copyOptions = useMemo<WechatCopyOptions>(() => ({
    color: activeTheme.color,
    soft: activeTheme.soft,
    fontSize: bodySettings.fontSize,
    lineHeight: 1.75 + lineGap * 0.12,
    textColor: bodySettings.textColor,
    background: backgroundMap[background],
    padding: contentPadding,
    radius,
    elements: elementSettings,
    codeHighlight,
  }), [activeTheme.color, activeTheme.soft, background, bodySettings.fontSize, bodySettings.textColor, codeHighlight, contentPadding, elementSettings, lineGap, radius]);
  const styleSettings = useMemo<SavedStyleSettings>(() => ({
    version: 2,
    themeKey,
    customColor,
    elements: cloneElementSettings(elementSettings),
    lineGap,
    background,
    contentPadding,
    radius,
    codeHighlight,
    copyOptions: cloneCopyOptions(copyOptions),
  }), [background, codeHighlight, contentPadding, copyOptions, customColor, elementSettings, lineGap, radius, themeKey]);
  const richArticleHtml = buildWechatHtml(previewHtml, copyOptions);

  useEffect(() => {
    setSelectionBox(null);
  }, [richArticleHtml, device]);

  useEffect(() => {
    const renderTheme = {
      color: activeTheme.color,
      soft: activeTheme.soft,
      textColor: elementSettings.chart.textColor,
      background: elementSettings.chart.backgroundColor,
    };
    [previewWrapRef.current, copySourceRef.current]
      .filter(Boolean)
      .forEach((container) => {
        renderMermaidBlocks(container as HTMLElement, renderTheme);
      });
  }, [richArticleHtml, activeTheme.color, activeTheme.soft, elementSettings.chart.backgroundColor, elementSettings.chart.textColor]);

  function updateElement(patch: Partial<ElementSettings>) {
    setElementSettings((prev) => ({
      ...prev,
      [selectedElement]: { ...prev[selectedElement], ...patch },
    }));
  }

  function applyTheme(next: Theme) {
    const themedTitleSettings = (settings: ElementSettings): ElementSettings => ({
      ...settings,
      textColor: settings.style === 0 || settings.style === 3 ? '#ffffff' : next.color,
      backgroundColor: settings.style === 1 || settings.style === 2 ? next.soft : next.color,
    });
    setElementSettings((prev) => ({
      ...prev,
      h1: themedTitleSettings(prev.h1),
      h2: themedTitleSettings(prev.h2),
      h3: themedTitleSettings(prev.h3),
      ul: { ...prev.ul, backgroundColor: next.soft },
      ol: { ...prev.ol, backgroundColor: next.soft },
      quote: { ...prev.quote, backgroundColor: next.soft },
      table: { ...prev.table, backgroundColor: next.soft },
      image: { ...prev.image, backgroundColor: next.soft },
      chart: { ...prev.chart, textColor: next.color, backgroundColor: next.soft },
      link: { ...prev.link, textColor: next.color, backgroundColor: next.color },
    }));
  }

  function chooseTheme(key: PresetThemeKey) {
    const next = themes[key];
    setThemeKey(key);
    applyTheme(next);
  }

  function chooseCustomTheme(color: string) {
    const next = {
      name: '自定义',
      color,
      soft: mixHex(color, '#ffffff', 0.08),
    };
    setCustomColor(color);
    setThemeKey('custom');
    applyTheme(next);
  }

  function openCustomColorPicker() {
    customColorInputRef.current?.click();
  }

  function dragDivider(which: 'left' | 'right', startX: number) {
    if (which === 'right' && settingsCollapsed) return;
    const startRight = rightWidth;
    const startPreviewWidth = previewColumnWidth;
    const previewMinWidth = device === 'mobile' ? mobilePreviewMinWidth : mobilePreviewMinWidth;
    const total = window.innerWidth;
    function move(event: MouseEvent) {
      const diff = ((event.clientX - startX) / total) * 100;
      if (which === 'left') {
        const pixelDiff = event.clientX - startX;
        const maxPreviewWidth = getMaxPreviewWidth(settingsCollapsed);
        const nextPreviewWidth = clamp(startPreviewWidth - pixelDiff, previewMinWidth, maxPreviewWidth);
        if (device === 'mobile') {
          setMobilePreviewWidth(Math.round(nextPreviewWidth));
        } else {
          setDesktopPreviewWidth(Math.round(nextPreviewWidth));
        }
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

  function switchDevice(nextDevice: DeviceMode) {
    if (nextDevice === device) return;
    if (nextDevice === 'desktop') {
      const nextWidth = Math.round(mobilePreviewWidth * previewDesktopRatio);
      setDesktopPreviewWidth(Math.min(nextWidth, getMaxPreviewWidth(settingsCollapsed)));
    }
    setDevice(nextDevice);
  }

  function getMaxPreviewWidth(collapsed: boolean) {
    const workspaceWidth = editorWorkspaceRef.current?.clientWidth || window.innerWidth;
    const settingsWidth = collapsed ? settingsCollapsedWidth : dividerWidth + settingsMinWidth;
    const reservedWidth = editorMinWidth + dividerWidth + settingsWidth;
    return Math.max(mobilePreviewMinWidth, workspaceWidth - reservedWidth);
  }

  function rerenderMermaidAfterPaint() {
    const renderTheme = {
      color: activeTheme.color,
      soft: activeTheme.soft,
      textColor: elementSettings.chart.textColor,
      background: elementSettings.chart.backgroundColor,
    };
    window.requestAnimationFrame(() => {
      [previewWrapRef.current, copySourceRef.current]
        .filter(Boolean)
        .forEach((container) => renderMermaidBlocks(container as HTMLElement, renderTheme));
    });
  }

  async function copyHtml() {
    setGlobalAction('copy');
    setProfileMessage('');
    const copyNode = document.createElement('div');
    try {
      const copyHtml = await buildRenderedCopyHtml(copySourceRef.current, richArticleHtml, copyOptions.background);
      copyNode.className = 'richCopySource';
      copyNode.setAttribute('aria-hidden', 'true');
      copyNode.innerHTML = copyHtml;
      document.body.appendChild(copyNode);
      await copyRichHtml(copyHtml, copyNode);
      setCopied(true);
      setProfileMessage('已复制到公众号富文本。');
      window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : '复制到公众号失败');
    } finally {
      copyNode.remove();
      setGlobalAction('');
    }
  }

  const editorPage = (
    <main ref={editorWorkspaceRef} className="workspace editorWorkspace" style={gridStyle}>
      <section className="editorPane">
        <PaneHeader icon={<Type size={22} />} title="Markdown 编辑" meta={`${markdown.length} 字符`} />
        <MarkdownEditor value={markdown} onChange={setMarkdown} />
      </section>

      <Divider label="调整预览宽度" onMouseDown={(x) => dragDivider('left', x)} />

      <section className="previewPane">
        <PaneHeader
          icon={<Smartphone size={22} />}
          title="预览效果"
          action={<DeviceSwitch device={device} setDevice={switchDevice} />}
        />
        <div className={`previewStage ${device}`}>
          <div className="phoneFrame">
            {device === 'mobile' && <div className="phoneStatus"><span>10:30</span><span>5G 100%</span></div>}
            <div className="wechatCopyPreviewWrap" ref={previewWrapRef}>
              <article
                className="wechatCopyPreview"
                onClick={(event) => {
                  const target = event.target as HTMLElement;
                  if (target.closest('a')) {
                    event.preventDefault();
                  }
                  const selectable = getSelectablePreviewElement(target);
                  const nextElement = selectable ? inferElementFromTarget(selectable) : null;
                  if (nextElement) {
                    setSelectedElement(nextElement);
                  }
                  updateSelectionBox(selectable, previewWrapRef.current, setSelectionBox);
                  rerenderMermaidAfterPaint();
                }}
                dangerouslySetInnerHTML={{ __html: richArticleHtml }}
              />
              {selectionBox && (
                <div
                  className="previewSelectionBox"
                  aria-hidden="true"
                  style={{
                    left: selectionBox.left,
                    top: selectionBox.top,
                    width: selectionBox.width,
                    height: selectionBox.height,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <Divider label="调整主题宽度" disabled={settingsCollapsed} onMouseDown={(x) => dragDivider('right', x)} />

      <aside className={`settingsPane ${settingsCollapsed ? 'collapsed' : ''}`}>
        <PaneHeader
          icon={<Palette size={22} />}
          title="主题定制"
          action={(
            <div className="paneActions">
              <button
                className="iconButton"
                type="button"
                title={settingsCollapsed ? '展开主题定制' : '收起主题定制'}
                aria-label={settingsCollapsed ? '展开主题定制' : '收起主题定制'}
                onClick={() => setSettingsCollapsed((collapsed) => !collapsed)}
              >
                {settingsCollapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
              </button>
              <button className="copyButton secondary small" onClick={() => setSaveThemeOpen(true)}><Save size={18} />保存主题</button>
              <button className="copyButton small" onClick={copyHtml} disabled={globalAction === 'copy'}>{globalAction === 'copy' ? <Loader2 className="spin" size={18} /> : <Copy size={18} />}{copied ? '已复制' : '复制到公众号'}</button>
            </div>
          )}
        />

        <div className="settingsPaneBody" aria-hidden={settingsCollapsed}>
          <section className="settingGroup">
            <div className="themeGrid">
              {(Object.entries(themes) as Array<[PresetThemeKey, Theme]>).map(([key, theme]) => (
                <button key={key} className={themeKey === key ? 'selected' : ''} style={{ '--theme-color': theme.color } as React.CSSProperties} onClick={() => chooseTheme(key)}>
                  <i />{theme.name}
                </button>
              ))}
              <button className={`customTheme ${themeKey === 'custom' ? 'selected' : ''}`} style={{ '--theme-color': customColor } as React.CSSProperties} onClick={openCustomColorPicker}>
                <i />自定义
              </button>
              <input
                ref={customColorInputRef}
                className="customColorInput"
                type="color"
                value={customColor}
                aria-label="选择自定义主题色"
                onChange={(event) => chooseCustomTheme(event.target.value)}
              />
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
              codeHighlight={codeHighlight}
              setCodeHighlight={setCodeHighlight}
              onChange={updateElement}
            />
          )}
        </section>
        </div>
      </aside>
    </main>
  );

  const pageContent = appRoute === 'editor' ? editorPage : (
    <Suspense fallback={<PageLoading />}>
      {appRoute === 'dashboard' && (
        <DashboardPage
          dashboard={dashboard}
          articles={articles}
          templates={templates}
          accounts={accounts}
          records={publishRecords}
          onNavigate={navigateTo}
          onLoadArticle={loadArticle}
        />
      )}
      {appRoute === 'style-learning' && <StyleLearningPage />}
      {appRoute === 'articles' && (
        <ArticleLibraryPage
          articles={articles}
          templates={templates}
          accounts={accounts}
          selectedTemplateId={selectedTemplateId}
          selectedAccountId={selectedAccountId}
          onRefresh={loadWorkspaceData}
          onLoadArticle={loadArticle}
          onPublishArticle={publishArticle}
          onDeleteArticle={(article) => void deleteArticle(article)}
        />
      )}
      {appRoute === 'templates' && (
        <TemplateCenterPage
          templates={templates}
          templateName={templateName}
          onTemplateNameChange={setTemplateName}
          onApplyTemplate={applySavedTemplate}
          onSaveTemplate={() => void saveCurrentTemplate(false)}
          onSetDefaultTemplate={() => void saveCurrentTemplate(true)}
          onDeleteTemplate={(template) => void deleteTemplate(template)}
          savingAction={globalAction}
        />
      )}
      {appRoute === 'accounts' && (
        <AccountSettingsPage
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          accountForm={accountForm}
          onSelectAccount={(account) => {
            setSelectedAccountId(account.id);
            setAccountForm({
              id: account.id,
              name: account.name,
              appId: account.appId,
              appSecret: '',
              author: account.author,
              defaultThumbMediaId: account.defaultThumbMediaId,
            });
          }}
          onAccountFormChange={setAccountForm}
          onNewAccount={resetAccountForm}
          onSaveAccount={() => void saveAccount()}
          onDeleteAccount={(account) => void deleteAccount(account)}
          onUploadCover={(file) => void uploadAccountCover(file)}
          savingAction={globalAction}
        />
      )}
      {appRoute === 'publish-records' && <PublishRecordsPage records={publishRecords} onDeleteRecord={(record) => void deletePublishRecord(record)} />}
    </Suspense>
  );

  return (
    <main className={`appShell${sideNavCollapsed ? ' sideNavCollapsed' : ''}`}>
      <aside className="sideNav">
        <div className="brandBlock">
          <span>微</span>
          <div className="brandText"><strong>公众号运营台</strong><small>选题到草稿箱</small></div>
          <button
            className="sideNavToggle"
            type="button"
            aria-label={sideNavCollapsed ? '展开左侧菜单' : '收起左侧菜单'}
            title={sideNavCollapsed ? '展开左侧菜单' : '收起左侧菜单'}
            aria-expanded={!sideNavCollapsed}
            onClick={() => setSideNavCollapsed((collapsed) => !collapsed)}
          >
            {sideNavCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav>
          {navItems.map((item) => (
            <button key={item.route} className={appRoute === item.route ? 'active' : ''} onClick={() => navigateTo(item.hash)} title={item.label}>
              {item.icon}<span className="navLabel">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="appMain">
        <header className="appTopbar">
          <div>
            <span>{getRouteEyebrow(appRoute)}</span>
            <h1>{getRouteTitle(appRoute)}</h1>
          </div>
          <div className="topActions">
            <button onClick={saveArticleDraft} disabled={globalAction === 'article'}>{globalAction === 'article' ? <Loader2 className="spin" size={16} /> : <Save size={16} />}暂存文章</button>
            <button onClick={() => navigateTo('#/editor')}><Type size={16} />打开编辑器</button>
            {user ? (
              <div className="userMenu">
                <button className="avatarButton" onClick={() => setProfileOpen((open) => !open)}>
                  <span>{user.displayName?.slice(0, 1) || user.username.slice(0, 1)}</span>
                  <ChevronDown size={14} />
                </button>
                {profileOpen && (
                  <div className="userDropdown">
                    <strong>{user.displayName || user.username}</strong>
                    <button onClick={() => setProfileOpen(true)}><User size={16} />我的主页</button>
                    <button onClick={logout}><LogOut size={16} />退出登录</button>
                  </div>
                )}
              </div>
            ) : (
              <button className="loginNavButton" onClick={() => setLoginOpen(true)}><LogIn size={16} />登录</button>
            )}
          </div>
        </header>

        <section className="appContent">
          {pageContent}
        </section>
      </section>

      <div
        ref={copySourceRef}
        className="richCopySource"
        aria-hidden="true"
        dangerouslySetInnerHTML={{
          __html: richArticleHtml,
        }}
      />
      {loginOpen && (
        <LoginDialog
          form={loginForm}
          loading={loginLoading}
          mode={authMode}
          message={profileMessage}
          onClose={() => setLoginOpen(false)}
          onChange={setLoginForm}
          onModeChange={(mode) => {
            setAuthMode(mode);
            setProfileMessage('');
          }}
          onSubmit={handleAuthSubmit}
        />
      )}
      {saveThemeOpen && (
        <SaveThemeDialog
          form={saveThemeForm}
          loading={saveThemeLoading}
          message={profileMessage}
          onClose={() => setSaveThemeOpen(false)}
          onChange={setSaveThemeForm}
          onSubmit={(event) => {
            event.preventDefault();
            void saveCurrentTheme();
          }}
        />
      )}
      {profileOpen && user && (
        <ProfileDrawer
          user={user}
          loading={profileLoading}
          message={profileMessage}
          templates={templates}
          accounts={accounts}
          articles={articles}
          templateName={templateName}
          accountForm={accountForm}
          articleMeta={articleMeta}
          selectedTemplateId={selectedTemplateId}
          selectedAccountId={selectedAccountId}
          onClose={() => setProfileOpen(false)}
          onTemplateNameChange={setTemplateName}
          onSaveTemplate={() => void saveCurrentTemplate(false)}
          onSetDefaultTemplate={() => void saveCurrentTemplate(true)}
          onApplyTemplate={applySavedTemplate}
          onDeleteTemplate={(template) => void deleteTemplate(template)}
          onAccountFormChange={setAccountForm}
          onSelectAccount={(account) => {
            setSelectedAccountId(account.id);
            setAccountForm({
              id: account.id,
              name: account.name,
              appId: account.appId,
              appSecret: '',
              author: account.author,
              defaultThumbMediaId: account.defaultThumbMediaId,
            });
          }}
          onNewAccount={resetAccountForm}
          onSaveAccount={() => void saveAccount()}
          onDeleteAccount={(account) => void deleteAccount(account)}
          onUploadCover={(file) => void uploadAccountCover(file)}
          onArticleMetaChange={setArticleMeta}
          onSaveArticle={() => void saveArticleDraft()}
          onLoadArticle={loadArticle}
          onDeleteArticle={(article) => void deleteArticle(article)}
        />
      )}
      {profileMessage && !loginOpen && !saveThemeOpen && !profileOpen && (
        <div className="toastNotice appToast" role="status">{profileMessage}</div>
      )}
    </main>
  );
}

function StyleConfigurator({
  element,
  settings,
  theme,
  codeHighlight,
  setCodeHighlight,
  onChange,
}: {
  element: ElementKey;
  settings: ElementSettings;
  theme: Theme;
  codeHighlight: boolean;
  setCodeHighlight: (enabled: boolean) => void;
  onChange: (patch: Partial<ElementSettings>) => void;
}) {
  const choices = getStyleChoices(element);
  return (
    <div className="styleDesk">
      {choices.map((label, index) => {
        const selected = settings.style === index;
        return (
          <section
            key={label}
            className={`styleCard ${selected ? 'selected' : ''} ${selected && settings.advanced ? 'expanded' : ''}`}
            onClick={() => onChange(getStylePatch(element, index, theme))}
          >
            <StylePreview element={element} index={index} label={label} theme={theme} settings={selected ? settings : { ...settings, ...getStylePatch(element, index, theme) }} />
            {selected && (
              <>
                <div className="styleCardTop">
                  <span>✓ 已选</span>
                  <button onClick={(event) => { event.stopPropagation(); onChange({ advanced: !settings.advanced }); }}>{settings.advanced ? '收起设置 ▲' : '高级设置 ▼'}</button>
                </div>
                {settings.advanced && (
                  <div className="advancedPanel" onClick={(event) => event.stopPropagation()}>
                    <div className="advancedTitle"><b>高级设置</b><button onClick={() => onChange(getResetSettings(element, theme))}>重置微调</button></div>
                    {element !== 'image' && <Slider label="字号" value={settings.fontSize} min={12} max={34} onChange={(value) => onChange({ fontSize: value })} />}
                    {element !== 'image' && <ColorInput label="文字颜色" value={settings.textColor} onChange={(value) => onChange({ textColor: value })} />}
                    {element === 'link' ? (
                      <>
                        <label className="checkRow">
                          <span>下划线</span>
                          <input type="checkbox" checked={settings.marker === 'underline'} onChange={(event) => onChange({ marker: event.target.checked ? 'underline' : 'none' })} />
                          <b>显示下划线</b>
                        </label>
                        <ColorInput label="线颜色" value={settings.backgroundColor} onChange={(value) => onChange({ backgroundColor: value })} />
                      </>
                    ) : (
                      <>
                        <ColorInput label="背景颜色" value={settings.backgroundColor} onChange={(value) => onChange({ backgroundColor: value })} />
                        <Slider label="背景圆角" value={settings.radius} min={0} max={32} onChange={(value) => onChange({ radius: value })} />
                        <div className="alignRow">
                          <span>对齐方式</span>
                          {(['left', 'center', 'right'] as const).map((align) => <button key={align} className={settings.align === align ? 'active' : ''} onClick={() => onChange({ align })}>{align === 'left' ? '左' : align === 'center' ? '居中' : '右'}</button>)}
                        </div>
                      </>
                    )}
                    {element === 'code' && (
                      <label className="checkRow">
                        <span>语法高亮</span>
                        <input type="checkbox" checked={codeHighlight} onChange={(event) => setCodeHighlight(event.target.checked)} />
                        <b>{codeHighlight ? '彩色高亮' : '纯色代码'}</b>
                      </label>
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

function PageLoading() {
  return <div className="pageLoading"><Loader2 className="spin" size={22} />页面加载中</div>;
}

function DashboardPage({
  dashboard,
  articles,
  templates,
  accounts,
  records,
  onNavigate,
  onLoadArticle,
}: {
  dashboard: DashboardStats | null;
  articles: SavedArticle[];
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  records: PublishRecord[];
  onNavigate: (hash: string) => void;
  onLoadArticle: (article: SavedArticle) => void;
}) {
  const stats = [
    { label: '文章总数', value: dashboard?.articleCount ?? articles.length, icon: <Library size={20} /> },
    { label: '暂存草稿', value: dashboard?.draftCount ?? articles.filter((item) => item.status === 'DRAFT').length, icon: <FileCode2 size={20} /> },
    { label: '已发布', value: dashboard?.publishedCount ?? articles.filter((item) => item.status === 'PUBLISHED').length, icon: <Send size={20} /> },
    { label: '模板', value: dashboard?.templateCount ?? templates.length, icon: <Palette size={20} /> },
    { label: '公众号', value: dashboard?.accountCount ?? accounts.length, icon: <Settings size={20} /> },
  ];
  return (
    <section className="dashboardPage">
      <div className="workflowStrip">
        {[
          ['学风格', '抓取参考文章样式', '#/style-learning'],
          ['做排版', '调主题并保存模板', '#/editor'],
          ['入库发布', '暂存文章并推草稿箱', '#/articles'],
        ].map(([title, desc, hash], index) => (
          <button key={title} onClick={() => onNavigate(hash)}>
            <b>{index + 1}</b>
            <span>{title}</span>
            <small>{desc}</small>
          </button>
        ))}
      </div>
      <div className="metricGrid">
        {stats.map((stat) => (
          <article key={stat.label} className="metricCard">
            {stat.icon}
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>
      <div className="dashboardGrid">
        <section className="opsPanel">
          <div className="sectionTitle"><h2>近期文章</h2><button onClick={() => onNavigate('#/articles')}>查看全部</button></div>
          <div className="compactList">
            {articles.slice(0, 6).map((article) => (
              <button key={article.id} onClick={() => onLoadArticle(article)}>
                <strong>{article.title}</strong>
                <span>{article.status} · {formatDate(article.updatedAt)}</span>
              </button>
            ))}
            {articles.length === 0 && <p className="emptyState">暂无暂存文章。</p>}
          </div>
        </section>
        <section className="opsPanel">
          <div className="sectionTitle"><h2>发布动态</h2><button onClick={() => onNavigate('#/publish-records')}>记录</button></div>
          <div className="compactList">
            {records.slice(0, 6).map((record) => (
              <div key={record.id} className="recordItem">
                <strong>{record.title}</strong>
                <span>{record.status} · {formatDate(record.createdAt)}</span>
              </div>
            ))}
            {records.length === 0 && <p className="emptyState">还没有发布记录。</p>}
          </div>
        </section>
      </div>
    </section>
  );
}

function ArticleLibraryPage({
  articles,
  templates,
  accounts,
  selectedTemplateId,
  selectedAccountId,
  onRefresh,
  onLoadArticle,
  onPublishArticle,
  onDeleteArticle,
}: {
  articles: SavedArticle[];
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  selectedTemplateId: string;
  selectedAccountId: string;
  onRefresh: () => void;
  onLoadArticle: (article: SavedArticle) => void;
  onPublishArticle: (article: SavedArticle, template?: ArticleTemplate) => Promise<PublishDraftResult>;
  onDeleteArticle: (article: SavedArticle) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [publishingArticleId, setPublishingArticleId] = useState('');
  const [publishMessage, setPublishMessage] = useState('');
  const filtered = articles.filter((article) => `${article.title}${article.digest}`.toLowerCase().includes(keyword.toLowerCase()));

  async function handlePublishArticle(article: SavedArticle) {
    setPublishingArticleId(article.id);
    setPublishMessage('');
    try {
      const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
      const result = await onPublishArticle(article, templates.find((template) => template.id === templateId));
      setPublishMessage(buildPublishMessage(result, article.title));
    } catch (error) {
      setPublishMessage(error instanceof Error ? error.message : '推送失败');
    } finally {
      setPublishingArticleId('');
    }
  }

  return (
    <section className="managementPage">
      <div className="toolbarPanel">
        <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索标题或摘要" />
        <button onClick={onRefresh}><Clock3 size={16} />刷新</button>
      </div>
      {publishMessage && <div className="inlineNotice">{publishMessage}</div>}
      <div className="dataTable">
        <div className="tableHead"><span>标题</span><span>状态</span><span>模板</span><span>公众号</span><span>更新时间</span><span>操作</span></div>
        {filtered.map((article) => {
          const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
          const accountId = article.accountId || selectedAccountId;
          return (
            <article key={article.id}>
              <div><strong>{article.title}</strong><small>{article.digest || '暂无摘要'}</small></div>
              <span>{article.status}</span>
              <span>{findName(templates, templateId, '未选择')}</span>
              <span>{findName(accounts, accountId, '未配置')}</span>
              <span>{formatDate(article.updatedAt)}</span>
              <div className="rowActions">
                <button onClick={() => onLoadArticle(article)}>编辑</button>
                <button disabled={publishingArticleId === article.id} onClick={() => void handlePublishArticle(article)}>
                  {publishingArticleId === article.id ? '推送中' : '推送草稿'}
                </button>
                <button className="dangerButton" onClick={() => onDeleteArticle(article)}><Trash2 size={15} />删除</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function TemplateCenterPage({
  templates,
  templateName,
  onTemplateNameChange,
  onApplyTemplate,
  onSaveTemplate,
  onSetDefaultTemplate,
  onDeleteTemplate,
  savingAction,
}: {
  templates: ArticleTemplate[];
  templateName: string;
  onTemplateNameChange: (name: string) => void;
  onApplyTemplate: (template: ArticleTemplate) => void;
  onSaveTemplate: () => void;
  onSetDefaultTemplate: () => void;
  onDeleteTemplate: (template: ArticleTemplate) => void;
  savingAction: string;
}) {
  return (
    <section className="managementPage">
      <div className="toolbarPanel">
        <input value={templateName} onChange={(event) => onTemplateNameChange(event.target.value)} placeholder="模板名称" />
        <button onClick={onSaveTemplate} disabled={savingAction === 'template'}>{savingAction === 'template' ? <Loader2 className="spin" size={16} /> : <Save size={16} />}保存当前排版</button>
        <button onClick={onSetDefaultTemplate} disabled={savingAction === 'defaultTemplate'}>{savingAction === 'defaultTemplate' ? <Loader2 className="spin" size={16} /> : <CheckCircle2 size={16} />}设为默认</button>
      </div>
      <div className="templateCards">
        {templates.map((template) => (
          <article key={template.id}>
            <div>
              <h3>{template.name}</h3>
              <span>{template.defaultTemplate ? '默认模板' : '普通模板'} · {formatDate(template.updatedAt)}</span>
            </div>
            {template.description && <p>{template.description}</p>}
            <pre>{JSON.stringify(template.settings, null, 2).slice(0, 260)}</pre>
            <div className="cardActions">
              <button onClick={() => onApplyTemplate(template)}>应用到编辑器</button>
              <button className="dangerButton" onClick={() => onDeleteTemplate(template)} disabled={template.defaultTemplate}><Trash2 size={15} />删除</button>
            </div>
          </article>
        ))}
        {templates.length === 0 && <p className="emptyState">暂无模板，先到排版编辑里保存当前参数。</p>}
      </div>
    </section>
  );
}

function AccountSettingsPage({
  accounts,
  selectedAccountId,
  accountForm,
  onSelectAccount,
  onAccountFormChange,
  onNewAccount,
  onSaveAccount,
  onDeleteAccount,
  onUploadCover,
  savingAction,
}: {
  accounts: WechatAccountConfig[];
  selectedAccountId: string;
  accountForm: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string };
  onSelectAccount: (account: WechatAccountConfig) => void;
  onAccountFormChange: (form: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string }) => void;
  onNewAccount: () => void;
  onSaveAccount: () => void;
  onDeleteAccount: (account: WechatAccountConfig) => void;
  onUploadCover: (file: File) => void;
  savingAction: string;
}) {
  return (
    <section className="accountPage">
      <aside className="accountRail">
        <button className={!selectedAccountId ? 'active' : ''} onClick={onNewAccount}>
          <strong><Plus size={15} />新增公众号</strong>
          <span>创建一套新的发布配置</span>
        </button>
        {accounts.map((account) => (
          <button key={account.id} className={selectedAccountId === account.id ? 'active' : ''} onClick={() => onSelectAccount(account)}>
            <strong>{account.name}</strong>
            <span>{account.appId || '未填写 AppID'}</span>
          </button>
        ))}
      </aside>
      <section className="accountFormPanel">
        <label className="stackField">公众号名称<input value={accountForm.name} onChange={(event) => onAccountFormChange({ ...accountForm, name: event.target.value })} /></label>
        <label className="stackField">AppID<input value={accountForm.appId} onChange={(event) => onAccountFormChange({ ...accountForm, appId: event.target.value })} /></label>
        <label className="stackField">AppSecret<input type="password" placeholder={accountForm.id ? '留空则保持原密钥' : ''} value={accountForm.appSecret} onChange={(event) => onAccountFormChange({ ...accountForm, appSecret: event.target.value })} /></label>
        <label className="stackField">默认作者<input value={accountForm.author} onChange={(event) => onAccountFormChange({ ...accountForm, author: event.target.value })} /></label>
        <figure className="coverPreview accountCoverPreview">
          <img src={coverPreviewSrc(accountForm.defaultThumbMediaId)} alt="默认封面" />
          <figcaption>{accountForm.defaultThumbMediaId ? '当前封面素材已配置' : '当前显示项目默认封面'}</figcaption>
        </figure>
        <label className="stackField">上传默认封面<input type="file" accept="image/*" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUploadCover(file);
          event.currentTarget.value = '';
        }} /></label>
        <label className="stackField">封面图片 URL 或 thumb_media_id<input placeholder="留空时使用默认网络封面并真实上传素材" value={accountForm.defaultThumbMediaId} onChange={(event) => onAccountFormChange({ ...accountForm, defaultThumbMediaId: event.target.value })} /></label>
        <div className="formActions">
          <button className="primaryWide" onClick={onSaveAccount} disabled={savingAction === 'account'}>{savingAction === 'account' ? <Loader2 className="spin" size={17} /> : <Save size={17} />}保存公众号配置</button>
          {accountForm.id && <button className="dangerWide" onClick={() => onDeleteAccount({ ...accountForm, hasSecret: true, userId: undefined })}><Trash2 size={17} />删除当前配置</button>}
        </div>
      </section>
    </section>
  );
}

function PublishRecordsPage({ records, onDeleteRecord }: { records: PublishRecord[]; onDeleteRecord: (record: PublishRecord) => void }) {
  return (
    <section className="managementPage">
      <div className="dataTable recordTable">
        <div className="tableHead"><span>文章</span><span>状态</span><span>草稿 media_id</span><span>消息</span><span>时间</span><span>操作</span></div>
        {records.map((record) => (
          <article key={record.id}>
            <div><strong>{record.title}</strong><small>{record.articleId}</small></div>
            <span>{record.status}</span>
            <span>{record.draftMediaId || '-'}</span>
            <span>{record.message || '-'}</span>
            <span>{formatDate(record.createdAt)}</span>
            <div className="rowActions"><button className="dangerButton" onClick={() => onDeleteRecord(record)}><Trash2 size={15} />删除</button></div>
          </article>
        ))}
      </div>
    </section>
  );
}

function buildPublishMessage(result: PublishDraftResult, title: string) {
  return `${result.message || '已推送到公众号草稿箱'}：${title}`;
}

function coverPreviewSrc(value: string) {
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')) {
    return value;
  }
  return defaultWechatCoverPath;
}

function LoginDialog({
  form,
  loading,
  mode,
  message,
  onClose,
  onChange,
  onModeChange,
  onSubmit,
}: {
  form: AuthForm;
  loading: boolean;
  mode: AuthMode;
  message: string;
  onClose: () => void;
  onChange: (form: AuthForm) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const isRegister = mode === 'register';
  return (
    <div className="modalLayer" role="dialog" aria-modal="true">
      <form className="loginDialog" onSubmit={onSubmit}>
        <div className="modalTitle">
          <div>
            <h2>{isRegister ? '注册工作台' : '登录工作台'}</h2>
            <p>{isRegister ? '创建账号后自动进入个人主页' : '登录后保存模板、公众号配置和暂存文章'}</p>
          </div>
          <button type="button" onClick={onClose}>×</button>
        </div>
        <div className="authModeTabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => onModeChange('login')}>登录</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => onModeChange('register')}>注册</button>
        </div>
        <label className="stackField">
          账号
          <input value={form.username} onChange={(event) => onChange({ ...form, username: event.target.value })} autoFocus />
        </label>
        {isRegister && (
          <label className="stackField">
            昵称
            <input value={form.displayName} onChange={(event) => onChange({ ...form, displayName: event.target.value })} placeholder="不填默认使用账号名" />
          </label>
        )}
        <label className="stackField">
          密码
          <input type="password" value={form.password} onChange={(event) => onChange({ ...form, password: event.target.value })} />
        </label>
        {message && <p className="inlineMessage">{message}</p>}
        <button className="primaryWide" type="submit" disabled={loading}>
          <LogIn size={18} />{loading ? (isRegister ? '注册中...' : '登录中...') : (isRegister ? '注册并登录' : '登录')}
        </button>
      </form>
    </div>
  );
}

function SaveThemeDialog({
  form,
  loading,
  message,
  onClose,
  onChange,
  onSubmit,
}: {
  form: { name: string; description: string };
  loading: boolean;
  message: string;
  onClose: () => void;
  onChange: (form: { name: string; description: string }) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="modalLayer" role="dialog" aria-modal="true">
      <form className="loginDialog themeSaveDialog" onSubmit={onSubmit}>
        <div className="modalTitle">
          <div>
            <h2>保存主题</h2>
            <p>保存当前编辑器里的完整主题样式</p>
          </div>
          <button type="button" onClick={onClose}>×</button>
        </div>
        <label className="stackField">
          主题名称
          <input value={form.name} onChange={(event) => onChange({ ...form, name: event.target.value })} placeholder="请输入主题名称" autoFocus required />
        </label>
        <label className="stackField">
          主题描述
          <textarea value={form.description} onChange={(event) => onChange({ ...form, description: event.target.value })} placeholder="可选，用来记录适用场景" />
        </label>
        {message && <p className="inlineMessage">{message}</p>}
        <button className="primaryWide" type="submit" disabled={loading}>
          <Save size={18} />{loading ? '保存中...' : '保存'}
        </button>
      </form>
    </div>
  );
}

function ProfileDrawer({
  user,
  loading,
  message,
  templates,
  accounts,
  articles,
  templateName,
  accountForm,
  articleMeta,
  selectedTemplateId,
  selectedAccountId,
  onClose,
  onTemplateNameChange,
  onSaveTemplate,
  onSetDefaultTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  onAccountFormChange,
  onSelectAccount,
  onNewAccount,
  onSaveAccount,
  onDeleteAccount,
  onUploadCover,
  onArticleMetaChange,
  onSaveArticle,
  onLoadArticle,
  onDeleteArticle,
}: {
  user: LoginUser;
  loading: boolean;
  message: string;
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  articles: SavedArticle[];
  templateName: string;
  accountForm: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string };
  articleMeta: { title: string; digest: string; author: string };
  selectedTemplateId: string;
  selectedAccountId: string;
  onClose: () => void;
  onTemplateNameChange: (name: string) => void;
  onSaveTemplate: () => void;
  onSetDefaultTemplate: () => void;
  onApplyTemplate: (template: ArticleTemplate) => void;
  onDeleteTemplate: (template: ArticleTemplate) => void;
  onAccountFormChange: (form: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string }) => void;
  onSelectAccount: (account: WechatAccountConfig) => void;
  onNewAccount: () => void;
  onSaveAccount: () => void;
  onDeleteAccount: (account: WechatAccountConfig) => void;
  onUploadCover: (file: File) => void;
  onArticleMetaChange: (meta: { title: string; digest: string; author: string }) => void;
  onSaveArticle: () => void;
  onLoadArticle: (article: SavedArticle) => void;
  onDeleteArticle: (article: SavedArticle) => void;
}) {
  return (
    <aside className="profileDrawer">
      <div className="drawerHeader">
        <div>
          <span>个人主页</span>
          <h2>{user.displayName || user.username}</h2>
        </div>
        <button onClick={onClose}>×</button>
      </div>
      {message && <p className="inlineMessage">{message}</p>}
      {loading && <p className="profileMuted">正在同步个人数据...</p>}

      <section className="profileSection">
        <div className="profileSectionHead">
          <h3><Palette size={18} />排版模板</h3>
          <button onClick={onSaveTemplate}><Save size={16} />保存当前</button>
        </div>
        <label className="stackField">
          模板名称
          <input value={templateName} onChange={(event) => onTemplateNameChange(event.target.value)} />
        </label>
        <div className="templateList">
          {templates.map((template) => (
            <div key={template.id} className={`listActionItem${selectedTemplateId === template.id ? ' active' : ''}`}>
              <button onClick={() => onApplyTemplate(template)}>
                <span>{template.name}</span>
                {template.defaultTemplate && <b><CheckCircle2 size={14} />默认</b>}
              </button>
              <button className="iconDanger" onClick={() => onDeleteTemplate(template)} disabled={template.defaultTemplate} title="删除模板"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <button className="secondaryWide" onClick={onSetDefaultTemplate}>设为默认使用</button>
      </section>

      <section className="profileSection">
        <div className="profileSectionHead">
          <h3><Settings size={18} />公众号配置</h3>
          <button onClick={onSaveAccount}><Save size={16} />保存配置</button>
        </div>
        <div className="accountList">
          <button className={!selectedAccountId ? 'active' : ''} onClick={onNewAccount}>
            <span>新增公众号</span>
            <small>创建新配置</small>
          </button>
          {accounts.map((account) => (
            <button key={account.id} className={selectedAccountId === account.id ? 'active' : ''} onClick={() => onSelectAccount(account)}>
              <span>{account.name}</span>
              <small>{account.appId || '未填写 AppID'}</small>
            </button>
          ))}
        </div>
        <label className="stackField">公众号名称<input value={accountForm.name} onChange={(event) => onAccountFormChange({ ...accountForm, name: event.target.value })} /></label>
        <label className="stackField">AppID<input value={accountForm.appId} onChange={(event) => onAccountFormChange({ ...accountForm, appId: event.target.value })} /></label>
        <label className="stackField">AppSecret<input type="password" placeholder={accountForm.id ? '留空则保持原密钥' : ''} value={accountForm.appSecret} onChange={(event) => onAccountFormChange({ ...accountForm, appSecret: event.target.value })} /></label>
        <label className="stackField">默认作者<input value={accountForm.author} onChange={(event) => onAccountFormChange({ ...accountForm, author: event.target.value })} /></label>
        <figure className="coverPreview accountCoverPreview">
          <img src={coverPreviewSrc(accountForm.defaultThumbMediaId)} alt="默认封面" />
          <figcaption>{accountForm.defaultThumbMediaId ? '当前封面素材已配置' : '当前显示项目默认封面'}</figcaption>
        </figure>
        <label className="stackField">上传默认封面<input type="file" accept="image/*" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUploadCover(file);
          event.currentTarget.value = '';
        }} /></label>
        <label className="stackField">封面图片 URL 或 thumb_media_id<input value={accountForm.defaultThumbMediaId} onChange={(event) => onAccountFormChange({ ...accountForm, defaultThumbMediaId: event.target.value })} /></label>
        {accountForm.id && <button className="dangerWide" onClick={() => onDeleteAccount({ ...accountForm, hasSecret: true, userId: undefined })}><Trash2 size={16} />删除当前公众号配置</button>}
      </section>

      <section className="profileSection">
        <div className="profileSectionHead">
          <h3><FileCode2 size={18} />暂存文章</h3>
          <button onClick={onSaveArticle}><Save size={16} />保存文章</button>
        </div>
        <label className="stackField">文章标题<input value={articleMeta.title} onChange={(event) => onArticleMetaChange({ ...articleMeta, title: event.target.value })} /></label>
        <label className="stackField">摘要<input value={articleMeta.digest} onChange={(event) => onArticleMetaChange({ ...articleMeta, digest: event.target.value })} /></label>
        <label className="stackField">作者<input value={articleMeta.author} onChange={(event) => onArticleMetaChange({ ...articleMeta, author: event.target.value })} /></label>
        <div className="articleList">
          {articles.map((article) => (
            <div key={article.id} className="listActionItem">
              <button onClick={() => onLoadArticle(article)}>
                <strong>{article.title}</strong>
                <span>{article.status} · {formatDate(article.updatedAt)}</span>
              </button>
              <button className="iconDanger" onClick={() => onDeleteArticle(article)} title="删除文章"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}

function StylePreview({ element, index, label, theme, settings }: { element: ElementKey; index: number; label: string; theme: Theme; settings: ElementSettings }) {
  const style = {
    '--theme-color': theme.color,
    '--theme-soft': theme.soft,
    '--preview-text': settings.textColor,
    '--preview-bg': settings.backgroundColor,
    '--preview-radius': `${settings.radius}px`,
    '--preview-align': settings.align,
  } as React.CSSProperties;
  if (element === 'h1' || element === 'h2' || element === 'h3') {
    return <div className={`stylePreview titleDemo titleDemo-${index}`} style={style}><span>{label}</span></div>;
  }
  if (element === 'code') {
    return (
      <div className={`stylePreview codeDemo codeDemo-${index}`} style={style}>
        <i /><i /><i />
        <code>
          <span className="keyword">pie</span> title Pets adopted by<br />
          volunteers<br />
          &nbsp;&nbsp;<span className="string">"Dogs"</span> <span className="property">:</span> 386<br />
          &nbsp;&nbsp;<span className="string">"Cats"</span> <span className="property">:</span> 85
        </code>
      </div>
    );
  }
  if (element === 'ul') {
    return <div className={`stylePreview listDemo unorderedListDemo listDemo-${index}`} style={style}><span>粗体：强调文字</span><span>斜体：补充说明</span><span>删除线：旧内容</span></div>;
  }
  if (element === 'ol') {
    return <div className={`stylePreview listDemo orderedListDemo listDemo-${index}`} style={style}><span>有序列表项 1</span><span>有序列表项 2</span><span>有序列表项 3</span></div>;
  }
  if (element === 'quote') {
    return (
      <div className={`stylePreview quoteDemo quoteDemo-${index}`} style={style}>
        {index === 2 && <b aria-hidden="true">“</b>}
        <span>这是一个引用</span>
      </div>
    );
  }
  if (element === 'table') {
    return <div className={`stylePreview tableDemo tableDemo-${index}`} style={style}><span>项目人员</span><span>年龄</span><span>微信号</span></div>;
  }
  if (element === 'image') {
    return <div className={`stylePreview imageDemo imageDemo-${index}`} style={style}><span /></div>;
  }
  if (element === 'chart') {
    return <div className={`stylePreview chartDemo chartDemo-${index}`} style={style}><span /><span /><span /></div>;
  }
  if (element === 'link') {
    return <div className={`stylePreview linkDemo linkDemo-${index}`} style={style}><span>新手小白，两周时间，学会用 cursor+cloudflare 做 AI 网站</span></div>;
  }
  return <div className={`stylePreview titleDemo titleDemo-${index}`} style={style}><span>{label}</span></div>;
}

function DeviceSwitch({ device, setDevice }: { device: DeviceMode; setDevice: (device: DeviceMode) => void }) {
  const nextDevice = device === 'desktop' ? 'mobile' : 'desktop';
  return (
    <button className="deviceToggle" onClick={() => setDevice(nextDevice)}>
      {device === 'desktop' ? <Monitor size={18} /> : <Smartphone size={18} />}
      {device === 'desktop' ? '电脑视图' : '手机视图'}
    </button>
  );
}

function MarkdownEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState({ start: 0, end: 0 });
  const selectedLength = Math.max(0, cursor.end - cursor.start);
  const beforeCursor = value.slice(0, cursor.start);
  const lineNumber = beforeCursor.split('\n').length;
  const columnNumber = beforeCursor.length - beforeCursor.lastIndexOf('\n');

  function syncCursor() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    setCursor({ start: textarea.selectionStart, end: textarea.selectionEnd });
  }

  function applyMarkdown(before: string, after = '', placeholder = '') {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const nextValue = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    const nextStart = start + before.length;
    const nextEnd = nextStart + selected.length;
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextStart, nextEnd);
      setCursor({ start: nextStart, end: nextEnd });
    });
  }

  function applyLinePrefix(prefix: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const selectedBlock = value.slice(lineStart, end);
    const nextBlock = selectedBlock
      .split('\n')
      .map((line) => line.trim() ? `${prefix}${line}` : line)
      .join('\n');
    const nextValue = `${value.slice(0, lineStart)}${nextBlock}${value.slice(end)}`;
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(lineStart, lineStart + nextBlock.length);
      syncCursor();
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const textarea = event.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const nextValue = `${value.slice(0, start)}  ${value.slice(end)}`;
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 2, start + 2);
      setCursor({ start: start + 2, end: start + 2 });
    });
  }

  return (
    <div className="markdownEditor">
      <div className="markdownToolbar" aria-label="Markdown 工具栏">
        <button type="button" title="一级标题" onClick={() => applyLinePrefix('# ')}><Type size={15} /></button>
        <button type="button" title="二级标题" onClick={() => applyLinePrefix('## ')}><Type size={13} /></button>
        <span />
        <button type="button" title="加粗" onClick={() => applyMarkdown('**', '**', '加粗文字')}><Bold size={15} /></button>
        <button type="button" title="斜体" onClick={() => applyMarkdown('*', '*', '斜体文字')}><Italic size={15} /></button>
        <button type="button" title="引用" onClick={() => applyLinePrefix('> ')}><Quote size={15} /></button>
        <span />
        <button type="button" title="无序列表" onClick={() => applyLinePrefix('- ')}><List size={15} /></button>
        <button type="button" title="有序列表" onClick={() => applyLinePrefix('1. ')}><ListOrdered size={15} /></button>
        <button type="button" title="分割线" onClick={() => applyMarkdown('\n\n---\n\n')}><Minus size={15} /></button>
        <span />
        <button type="button" title="链接" onClick={() => applyMarkdown('[', '](https://)', '链接文字')}><Link2 size={15} /></button>
        <button type="button" title="图片" onClick={() => applyMarkdown('![', '](https://)', '图片描述')}><Image size={15} /></button>
        <button type="button" title="代码块" onClick={() => applyMarkdown('\n```ts\n', '\n```\n', '代码')}><FileCode2 size={15} /></button>
      </div>
      <textarea
        ref={textareaRef}
        className="markdownSourceEditor"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClick={syncCursor}
        onKeyUp={syncCursor}
        onSelect={syncCursor}
        onKeyDown={handleKeyDown}
        placeholder="输入或粘贴 Markdown 内容"
        spellCheck={false}
      />
      <div className="markdownEditorStatus">
        <span>第 {lineNumber} 行，第 {columnNumber} 列</span>
        <span>{selectedLength > 0 ? `已选 ${selectedLength} 字符` : `${value.split(/\s+/).filter(Boolean).length} 词`}</span>
      </div>
    </div>
  );
}

function ElementTabs({ selected, onSelect }: { selected: ElementKey; onSelect: (value: ElementKey) => void }) {
  const keys: ElementKey[] = ['body', 'h1', 'h2', 'h3', 'code', 'ul', 'ol', 'quote', 'table', 'image', 'chart', 'link'];
  const [expanded, setExpanded] = useState(false);
  const visibleKeys = expanded ? keys : keys.slice(0, 4);
  return (
    <section className={`elementTabs ${expanded ? 'expanded' : ''}`}>
      {visibleKeys.map((key) => (
        <button key={key} className={selected === key ? 'active' : ''} onClick={() => onSelect(key)}>
          {elementIcons[key]}{elementNames[key]}
        </button>
      ))}
      <button
        type="button"
        className="elementTabsMore"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <ChevronDown size={18} />{expanded ? '收起' : '更多'}
      </button>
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

function Divider({ label, disabled = false, onMouseDown }: { label?: string; disabled?: boolean; onMouseDown: (x: number) => void }) {
  return (
    <div
      className={`divider ${disabled ? 'disabled' : ''}`}
      role="separator"
      aria-label={label}
      title={label}
      onMouseDown={(event) => !disabled && onMouseDown(event.clientX)}
    />
  );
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
    <label className="fieldRow colorFieldRow">
      <span>{label}</span>
      <span className="colorValue">{value}</span>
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
  if (element === 'link') return linkStyles;
  if (element === 'table') return ['清爽表格', '主题表头', '卡片表格'];
  if (element === 'quote') return ['左线引用', '卡片引用', '引号引用'];
  if (element === 'chart') return ['流程卡片', '图表容器', '公众号图片位'];
  return genericStyles;
}

function getStylePatch(element: ElementKey, index: number, theme: Theme): Partial<ElementSettings> {
  if (element === 'h1' || element === 'h2' || element === 'h3') {
    const styleDefaults: Record<number, Partial<ElementSettings>> = {
      0: { textColor: '#ffffff', backgroundColor: theme.color, radius: 8 },
      1: { textColor: theme.color, backgroundColor: theme.soft, radius: 10 },
      2: { textColor: theme.color, backgroundColor: theme.soft, radius: 12 },
      3: { textColor: '#ffffff', backgroundColor: theme.color, radius: 10 },
      4: { textColor: theme.color, backgroundColor: theme.color, radius: 0 },
    };
    return {
      style: index,
      ...styleDefaults[index],
    };
  }
  if (element === 'code') {
    return {
      style: index,
      backgroundColor: index === 1 ? '#f8fafc' : index === 2 ? theme.soft : '#151b22',
      textColor: index === 1 ? '#303847' : index === 2 ? theme.color : '#fa8c16',
      radius: index === 1 ? 10 : index === 2 ? 8 : 12,
    };
  }
  if (element === 'quote') {
    return {
      style: index,
      backgroundColor: theme.soft,
      textColor: index === 2 ? theme.color : '#4b5565',
      radius: index === 0 ? 8 : 12,
    };
  }
  if (element === 'ul' || element === 'ol') {
    return {
      style: index,
      backgroundColor: theme.soft,
      textColor: '#303847',
      radius: index === 0 ? 10 : 12,
      marker: listStyles[index] ?? '默认',
    };
  }
  if (element === 'table') {
    return {
      style: index,
      backgroundColor: theme.soft,
      textColor: '#303847',
      radius: index === 2 ? 12 : 8,
    };
  }
  if (element === 'image') {
    return {
      style: index,
      backgroundColor: theme.soft,
      textColor: '#303847',
      radius: index === 0 ? 10 : index === 1 ? 4 : 14,
    };
  }
  if (element === 'chart') {
    return {
      style: index,
      backgroundColor: theme.soft,
      textColor: index === 0 ? theme.color : '#303847',
      radius: index === 2 ? 14 : 10,
    };
  }
  if (element === 'link') {
    return {
      style: index,
      textColor: index === 0 ? '#c75f3d' : theme.color,
      backgroundColor: index === 0 ? '#c75f3d' : theme.color,
      marker: index === 2 ? 'none' : 'underline',
    };
  }
  return { style: index };
}

function getResetSettings(element: ElementKey, theme: Theme): ElementSettings {
  return { ...baseSettings[element], ...getStylePatch(element, baseSettings[element].style, theme) };
}

function decorateHtml(html: string) {
  const counts: Partial<Record<ElementKey, number>> = {};
  const decorate = (kind: ElementKey, tag: string, content: string) => {
    const next = (counts[kind] ?? 0) + 1;
    counts[kind] = next;
    const blockId = `${kind}-${next}`;
    return `<${tag} data-kind="${kind}" data-block-id="${blockId}">${content}</${tag}>`;
  };
  const decorateEmpty = (kind: ElementKey, tagStart: string) => {
    const next = (counts[kind] ?? 0) + 1;
    counts[kind] = next;
    const blockId = `${kind}-${next}`;
    return `<${tagStart} data-kind="${kind}" data-block-id="${blockId}" `;
  };

  const withHighlightedCode = html.replace(/<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g, (match: string, language = '', code: string) => {
    if (language === 'mermaid') return match;
    return `<pre><code class="language-${language || 'text'}">${highlightCode(code, language)}</code></pre>`;
  });

  const withMermaid = withHighlightedCode.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (_, code: string) => {
    const next = (counts.chart ?? 0) + 1;
    counts.chart = next;
    const blockId = `chart-${next}`;
    const source = decodeHtml(code).trim();
    return `<section data-kind="chart" data-block-id="${blockId}" class="mermaidPreview"><b>Mermaid 图表</b><div class="mermaidDiagram" data-mermaid-source="${escapeAttribute(source)}"></div><pre>${escapeHtml(source)}</pre></section>`;
  });
  return withMermaid
    .replace(/<h1>([\s\S]*?)<\/h1>/g, (_, content: string) => decorate('h1', 'h1', `<span>${content}</span>`))
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_, content: string) => decorate('h2', 'h2', `<span>${content}</span>`))
    .replace(/<h3>([\s\S]*?)<\/h3>/g, (_, content: string) => decorate('h3', 'h3', `<span>${content}</span>`))
    .replace(/<p>([\s\S]*?)<\/p>/g, (_, content: string) => decorate('body', 'p', content))
    .replace(/<pre>([\s\S]*?)<\/pre>/g, (_, content: string) => decorate('code', 'pre', content))
    .replace(/<ul>([\s\S]*?)<\/ul>/g, (_, content: string) => decorate('ul', 'ul', content))
    .replace(/<ol>([\s\S]*?)<\/ol>/g, (_, content: string) => decorate('ol', 'ol', content))
    .replace(/<a([^>]*)>([\s\S]*?)<\/a>/g, (_, attrs: string, content: string) => {
      const next = (counts.link ?? 0) + 1;
      counts.link = next;
      const blockId = `link-${next}`;
      return `<a${attrs} data-kind="link" data-block-id="${blockId}">${content}</a>`;
    })
    .replace(/<blockquote>([\s\S]*?)<\/blockquote>/g, (_, content: string) => decorate('quote', 'blockquote', content))
    .replace(/<table>([\s\S]*?)<\/table>/g, (_, content: string) => decorate('table', 'table', content))
    .replace(/<img /g, () => decorateEmpty('image', 'img'));
}

function buildWechatHtml(html: string, options: WechatCopyOptions) {
  const withoutBlockState = html
    .replace(/\sdata-kind="[^"]*"/g, '')
    .replace(/\sdata-block-id="[^"]*"/g, '');
  const cleaned = (options.codeHighlight ? inlineCodeTokenStyles(withoutBlockState) : stripCodeTokenSpans(withoutBlockState))
    .replace(/\sclass="([^"]*)"/g, (_, className: string) => {
      const keep = className
        .split(/\s+/)
        .filter((name) => ['mermaidPreview', 'mermaidDiagram'].includes(name))
        .join(' ');
      return keep ? ` class="${keep}"` : '';
    });

  let content = cleaned
    .replace(/<h1><span>([\s\S]*?)<\/span><\/h1>/g, (_, content: string) => renderCopyTitle('h1', content, options))
    .replace(/<h2><span>([\s\S]*?)<\/span><\/h2>/g, (_, content: string) => renderCopyTitle('h2', content, options))
    .replace(/<h3><span>([\s\S]*?)<\/span><\/h3>/g, (_, content: string) => renderCopyTitle('h3', content, options))
    .replace(/<h1>([\s\S]*?)<\/h1>/g, (_, content: string) => renderCopyTitle('h1', content, options))
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_, content: string) => renderCopyTitle('h2', content, options))
    .replace(/<h3>([\s\S]*?)<\/h3>/g, (_, content: string) => renderCopyTitle('h3', content, options))
    .replace(/<section class="mermaidPreview"/g, `<section class="mermaidPreview" style="${toStyle(getChartStyle(options))}"`)
    .replace(/<b>Mermaid 图表<\/b>/g, `<b style="${toStyle({
      display: 'block',
      margin: '0 0 12px',
      color: options.elements.chart.textColor,
      'font-weight': 700,
    })}">Mermaid 图表</b>`)
    .replace(/<p>/g, `<p style="${toStyle({
      margin: '18px 0',
      padding: options.elements.body.radius > 0 || options.elements.body.backgroundColor !== '#ffffff' ? '10px 12px' : undefined,
      color: options.elements.body.textColor,
      background: options.elements.body.backgroundColor !== '#ffffff' ? options.elements.body.backgroundColor : undefined,
      'border-radius': options.elements.body.radius > 0 ? `${options.elements.body.radius}px` : undefined,
      'font-size': `${options.elements.body.fontSize}px`,
      'line-height': String(options.lineHeight),
      'text-align': options.elements.body.align,
    })}">`)
    .replace(/<strong>/g, `<strong style="${toStyle({ color: options.color, 'font-weight': 700 })}">`)
    .replace(/<a /g, `<a style="${toStyle({
      color: options.elements.link.textColor,
      'font-size': `${options.elements.link.fontSize}px`,
      'font-weight': options.elements.link.style === 1 ? 700 : undefined,
      'text-decoration': options.elements.link.marker === 'underline' ? 'underline' : 'none',
      'text-decoration-color': options.elements.link.backgroundColor,
      'text-underline-offset': '5px',
      'text-decoration-thickness': '1.5px',
      'word-break': 'break-word',
    })}" `)
    .replace(/<blockquote>/g, `<blockquote style="${toStyle(getQuoteStyle(options))}">${getQuotePrefix(options)}`)
    .replace(/<ul>/g, `<ul style="${toStyle(getListStyle('ul', options))}">`)
    .replace(/<ol>/g, `<ol style="${toStyle(getListStyle('ol', options))}">`)
    .replace(/<li>/g, '<li style="margin:8px 0;color:inherit;font-size:inherit;line-height:inherit;">')
    .replace(/<pre>/g, `<pre style="${toStyle(getCodeBlockStyle(options))}">`)
    .replace(/<pre style="([^"]*)"><code>/g, '<pre style="$1"><code style="display:block;color:inherit;background:transparent;padding:0;border-radius:0;font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;white-space:pre-wrap;">')
    .replace(/<code>/g, `<code style="${toStyle({
      color: options.color,
      background: options.soft,
      padding: '2px 7px',
      'border-radius': '4px',
    })}">`)
    .replace(/<table>/g, `<table style="${toStyle(getTableStyle(options))}">`)
    .replace(/<th>/g, `<th style="${toStyle(getTableCellStyle('th', options))}">`)
    .replace(/<td>/g, `<td style="${toStyle(getTableCellStyle('td', options))}">`)
    .replace(/<img /g, `<img style="${toStyle({
      'max-width': '100%',
      width: options.elements.image.fontSize > 14 ? `${Math.min(100, Math.max(40, options.elements.image.fontSize * 4))}%` : undefined,
      display: 'block',
      margin: options.elements.image.align === 'left' ? '22px 0' : options.elements.image.align === 'right' ? '22px 0 22px auto' : '22px auto',
      padding: options.elements.image.style === 1 ? '10px' : undefined,
      border: options.elements.image.style === 1 ? '1px solid #d8e0ec' : undefined,
      'border-radius': `${options.elements.image.radius}px`,
      background: options.elements.image.backgroundColor,
      'box-shadow': options.elements.image.style === 2 ? '0 12px 28px rgba(32,41,56,.16)' : undefined,
    })}" `);

  content = applyCustomListMarkers(content, 'ul', options);
  content = applyCustomListMarkers(content, 'ol', options);

  return `<section style="${toStyle({
    margin: '0',
    padding: `${options.padding}px`,
    'border-radius': `${options.radius}px`,
    background: options.background,
    color: options.textColor,
    'font-size': `${options.fontSize}px`,
    'line-height': String(options.lineHeight),
  })}">${content}</section>`;
}

function renderArticleWithTemplate(markdownText: string, template?: ArticleTemplate) {
  const settings = template?.settings as SavedStyleSettings | undefined;
  const options = isWechatCopyOptions(settings?.copyOptions)
    ? cloneCopyOptions(settings.copyOptions)
    : getFallbackCopyOptions(template);
  return buildWechatHtml(decorateHtml(marked.parse(markdownText || '') as string), options);
}

function getFallbackCopyOptions(template?: ArticleTemplate): WechatCopyOptions {
  const theme = template?.theme as Record<string, unknown> | undefined;
  const color = typeof theme?.color === 'string' ? theme.color : themes.orange.color;
  const soft = typeof theme?.soft === 'string' ? theme.soft : mixHex(color, '#ffffff', 0.08);
  const elements = cloneElementSettings(baseSettings);
  elements.h1 = { ...elements.h1, backgroundColor: color };
  elements.h2 = { ...elements.h2, textColor: color, backgroundColor: soft };
  elements.h3 = { ...elements.h3, textColor: color, backgroundColor: soft };
  elements.link = { ...elements.link, textColor: color, backgroundColor: color };
  return {
    color,
    soft,
    fontSize: elements.body.fontSize,
    lineHeight: 1.87,
    textColor: elements.body.textColor,
    background: '#ffffff',
    padding: 24,
    radius: 12,
    elements,
    codeHighlight: true,
  };
}

function inlineCodeTokenStyles(html: string) {
  return html
    .replace(/\sclass="token keyword"/g, ' style="color:#d778ff;"')
    .replace(/\sclass="token string"/g, ' style="color:#9ad17b;"')
    .replace(/\sclass="token number"/g, ' style="color:#f2d06b;"')
    .replace(/\sclass="token property"/g, ' style="color:#8fd0ff;"')
    .replace(/\sclass="token comment"/g, ' style="color:#7d8998;"')
    .replace(/\sclass="token punctuation"/g, ' style="color:#79c6ff;"');
}

function stripCodeTokenSpans(html: string) {
  return html.replace(/<span class="token [^"]+">([\s\S]*?)<\/span>/g, '$1');
}

function renderMermaidBlocks(container: HTMLElement, theme: MermaidRenderTheme) {
  container.querySelectorAll<HTMLElement>('.mermaidDiagram[data-mermaid-source]').forEach((block) => {
    const source = block.dataset.mermaidSource || '';
    const renderKey = JSON.stringify({ source, theme });
    if (!source || block.dataset.renderKey === renderKey) return;

    block.dataset.renderKey = renderKey;
    block.innerHTML = '<span class="mermaidLoading">图表渲染中...</span>';
    block.closest<HTMLElement>('.mermaidPreview')?.classList.remove('mermaidError');

    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'base',
      themeVariables: {
        primaryColor: theme.soft,
        primaryTextColor: theme.textColor,
        primaryBorderColor: theme.color,
        lineColor: theme.color,
        secondaryColor: '#ffffff',
        tertiaryColor: theme.background,
        fontFamily: 'Inter, PingFang SC, Microsoft YaHei, Arial, sans-serif',
      },
    });

    const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    mermaid.render(id, source)
      .then(({ svg }) => {
        if (block.dataset.renderKey !== renderKey) return;
        block.innerHTML = `<div class="mermaidSvg" aria-label="Mermaid 图表">${normalizeMermaidSvg(svg)}</div>`;
      })
      .catch((error) => {
        if (block.dataset.renderKey !== renderKey) return;
        block.closest<HTMLElement>('.mermaidPreview')?.classList.add('mermaidError');
        block.innerHTML = `<span class="mermaidLoading">${escapeHtml(getErrorMessage(error))}</span>`;
      });
  });
}

function normalizeMermaidSvg(svg: string) {
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1];
  const [, , width = '', height = ''] = viewBox?.split(/\s+/) ?? [];
  return svg
    .replace(/\sstyle="max-width:[^"]*"/, '')
    .replace(/\swidth="100%"/, width ? ` width="${Math.ceil(Number(width))}"` : ' width="560"')
    .replace(/<svg\b(?![^>]*\sheight=)/, `<svg height="${height ? Math.ceil(Number(height)) : 320}"`);
}

async function buildRenderedCopyHtml(sourceElement: HTMLElement | null, fallbackHtml: string, background: string) {
  if (!sourceElement) return fallbackHtml;

  await waitForMermaidBlocks(sourceElement);
  const clone = sourceElement.cloneNode(true) as HTMLElement;
  await replaceMermaidSvgWithImages(clone, background);
  return clone.innerHTML;
}

async function waitForMermaidBlocks(container: HTMLElement) {
  const deadline = Date.now() + 1800;
  while (Date.now() < deadline) {
    const blocks = Array.from(container.querySelectorAll<HTMLElement>('.mermaidDiagram'));
    const pending = blocks.some((block) => !block.querySelector('svg') && !block.closest('.mermaidError'));
    if (!pending) return;
    await new Promise((resolve) => window.setTimeout(resolve, 80));
  }
}

async function replaceMermaidSvgWithImages(container: HTMLElement, background: string) {
  const sections = Array.from(container.querySelectorAll<HTMLElement>('.mermaidPreview'));
  await Promise.all(sections.map(async (section) => {
    const diagram = section.querySelector<HTMLElement>('.mermaidDiagram');
    const svg = diagram?.querySelector<SVGSVGElement>('svg');
    section.querySelector('pre')?.remove();

    if (!diagram || !svg) return;

    try {
      const dataUrl = await svgToPngDataUrl(svg, background);
      const box = getSvgSize(svg);
      diagram.innerHTML = `<img src="${dataUrl}" alt="Mermaid 图表" style="${toStyle({
        display: 'block',
        width: '100%',
        'max-width': '100%',
        height: 'auto',
        margin: '0 auto',
        border: '0',
        'border-radius': '8px',
      })}">`;
      diagram.removeAttribute('data-mermaid-source');
      diagram.setAttribute('style', toStyle({
        width: '100%',
        margin: '0 auto',
        'text-align': 'center',
      }));
    } catch {
      diagram.setAttribute('style', toStyle({
        padding: '14px',
        background: '#f8fafc',
        color: '#667285',
        'font-size': '13px',
        'line-height': '1.7',
        'text-align': 'center',
      }));
      diagram.textContent = 'Mermaid 图表复制失败，请在预览中截图使用';
    }
  }));
}

async function svgToPngDataUrl(svg: SVGSVGElement, background: string) {
  const box = getSvgSize(svg);
  const serializer = new XMLSerializer();
  const svgText = serializer.serializeToString(svg);
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  const image = new window.Image();
  image.decoding = 'async';
  image.src = svgUrl;
  await image.decode();

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.width * scale);
  canvas.height = Math.ceil(box.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.scale(scale, scale);
  context.fillStyle = background || '#ffffff';
  context.fillRect(0, 0, box.width, box.height);
  context.drawImage(image, 0, 0, box.width, box.height);
  return canvas.toDataURL('image/png');
}

function getSvgSize(svg: SVGSVGElement) {
  const viewBox = svg.getAttribute('viewBox')?.split(/\s+/).map(Number);
  const width = Number(svg.getAttribute('width')) || viewBox?.[2] || svg.getBoundingClientRect().width || 560;
  const height = Number(svg.getAttribute('height')) || viewBox?.[3] || svg.getBoundingClientRect().height || 320;
  return {
    width: Math.max(1, Math.ceil(width)),
    height: Math.max(1, Math.ceil(height)),
  };
}

function getSelectablePreviewElement(target: HTMLElement) {
  const chart = target.closest<HTMLElement>('section');
  if (chart?.firstElementChild?.tagName.toLowerCase() === 'b') return chart;
  return target.closest<HTMLElement>('h1,h2,h3,pre,ul,ol,blockquote,table,img,a,p');
}

function updateSelectionBox(element: HTMLElement | null, container: HTMLElement | null, setSelectionBox: (box: SelectionBox | null) => void) {
  if (!element || !container) {
    setSelectionBox(null);
    return;
  }
  const elementRect = element.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  setSelectionBox({
    left: elementRect.left - containerRect.left - 6,
    top: elementRect.top - containerRect.top - 6,
    width: elementRect.width + 12,
    height: elementRect.height + 12,
  });
}

function inferElementFromTarget(target: HTMLElement): ElementKey | null {
  const element = target.closest('h1,h2,h3,pre,ul,ol,blockquote,table,img,a,p,section');
  const tag = element?.tagName.toLowerCase();
  if (tag === 'h1' || tag === 'h2' || tag === 'h3') return tag;
  if (tag === 'pre') return 'code';
  if (tag === 'ul') return 'ul';
  if (tag === 'ol') return 'ol';
  if (tag === 'blockquote') return 'quote';
  if (tag === 'table') return 'table';
  if (tag === 'img') return 'image';
  if (tag === 'a') return 'link';
  if (tag === 'section' && element?.firstElementChild?.tagName.toLowerCase() === 'b') return 'chart';
  if (tag === 'p') return 'body';
  return null;
}

function renderCopyTitle(tag: 'h1' | 'h2' | 'h3', content: string, options: WechatCopyOptions) {
  const settings = options.elements[tag];
  const level = Number(tag.slice(1));
  const margin = level === 1 ? '0 0 24px' : level === 2 ? '32px 0 18px' : '28px 0 14px';
  const lineHeight = level === 1 ? '1.35' : level === 2 ? '1.45' : '1.5';
  const base = {
    margin,
    padding: '0',
    color: settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'line-height': lineHeight,
    'text-align': settings.align,
  };
  const inlineBlock = ['0', '1'].includes(String(settings.style));
  const spanCss = toStyle(titleSpanStyle(settings, options, level));
  const hStyle = titleBlockStyle(base, settings, options);
  const inner = inlineBlock || spanCss ? `<span style="${spanCss}">${content}</span>` : content;

  return `<${tag} style="${toStyle(hStyle)}">${inner}</${tag}>`;
}

function titleBlockStyle(base: Record<string, string | number | undefined>, settings: ElementSettings, options: WechatCopyOptions) {
  if (settings.style === 0) return { ...base, 'border-bottom': `3px solid ${options.color}` };
  if (settings.style === 1) return base;
  if (settings.style === 2) return { ...base, padding: '14px 18px', 'border-left': `6px solid ${options.color}`, 'border-radius': `${settings.radius}px`, background: settings.backgroundColor };
  if (settings.style === 3) return { ...base, padding: '14px 18px', 'border-radius': `${settings.radius}px`, background: settings.backgroundColor, 'box-shadow': '0 12px 24px rgba(15,23,42,.12)' };
  return { ...base, padding: '0 0 10px', 'border-bottom': `3px solid ${settings.backgroundColor}` };
}

function titleSpanStyle(settings: ElementSettings, options: WechatCopyOptions, level: number) {
  if (settings.style === 0) {
    return {
      display: 'inline-block',
      padding: level === 1 ? '8px 16px' : '10px 18px',
      'border-radius': `${settings.radius}px ${settings.radius}px 0 0`,
      background: settings.backgroundColor,
    };
  }
  if (settings.style === 1) {
    return {
      display: 'inline',
      padding: '0 8px 2px',
      'border-radius': `${settings.radius}px`,
      background: `linear-gradient(transparent 54%, ${transparentize(settings.backgroundColor, 0.82)} 54%)`,
      '-webkit-box-decoration-break': 'clone',
      'box-decoration-break': 'clone',
    };
  }
  return {};
}

function getQuoteStyle(options: WechatCopyOptions) {
  const settings = options.elements.quote;
  const card = settings.style === 1;
  const quoteMark = settings.style === 2;
  return {
    margin: '22px 0',
    padding: quoteMark ? '14px 16px 14px 48px' : '14px 16px',
    border: card ? `1px solid ${mixHex(options.color, '#d8e0ec', 0.35)}` : undefined,
    'border-left': card || quoteMark ? '0' : `5px solid ${options.color}`,
    'border-radius': `${settings.radius}px`,
    background: card ? '#ffffff' : settings.backgroundColor,
    color: quoteMark ? options.color : settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'line-height': '1.8',
    'text-align': settings.align,
    'box-shadow': card ? '0 12px 28px rgba(15,23,42,.08)' : undefined,
    position: quoteMark ? 'relative' : undefined,
  };
}

function getQuotePrefix(options: WechatCopyOptions) {
  if (options.elements.quote.style !== 2) return '';
  return `<span style="${toStyle({
    position: 'absolute',
    left: '18px',
    top: '5px',
    color: options.color,
    'font-size': '46px',
    'font-weight': 900,
    'line-height': 1,
  })}">“</span>`;
}

function getListStyle(kind: 'ul' | 'ol', options: WechatCopyOptions) {
  const settings = options.elements[kind];
  return {
    margin: '22px 0',
    padding: kind === 'ul' ? '16px 22px 16px 38px' : '16px 22px 16px 42px',
    'border-left': settings.style === 1 ? `4px solid ${options.color}` : undefined,
    'border-radius': `${settings.radius}px`,
    background: settings.backgroundColor,
    color: settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'line-height': '1.8',
    'text-align': settings.align,
    'list-style-type': getCopyListStyle(kind, settings.style),
  };
}

function getCodeBlockStyle(options: WechatCopyOptions) {
  const settings = options.elements.code;
  const dark = settings.style === 0;
  const prompt = settings.style === 2;
  return {
    margin: '22px 0',
    padding: dark ? '56px 22px 22px' : prompt ? '18px 20px 18px 24px' : '22px',
    border: settings.style === 1 ? `1px solid ${mixHex(options.color, '#d8e0ec', 0.22)}` : undefined,
    'border-left': prompt ? `5px solid ${options.color}` : undefined,
    'border-radius': `${settings.radius}px`,
    background: dark
      ? `radial-gradient(circle at 28px 28px, #ff5f56 0 6px, transparent 7px), radial-gradient(circle at 50px 28px, #ffbd2e 0 6px, transparent 7px), radial-gradient(circle at 72px 28px, #27c93f 0 6px, transparent 7px), linear-gradient(135deg, rgba(255,255,255,.06), transparent 34%), ${settings.backgroundColor}`
      : settings.backgroundColor,
    color: settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'line-height': '1.7',
    'white-space': 'pre-wrap',
    'text-align': settings.align,
    'box-shadow': dark ? 'inset 0 0 0 1px rgba(255,255,255,.06), 0 18px 38px rgba(15,23,42,.18)' : '0 10px 24px rgba(15,23,42,.08)',
  };
}

function getTableStyle(options: WechatCopyOptions) {
  const settings = options.elements.table;
  return {
    width: '100%',
    margin: '22px 0',
    'border-collapse': settings.style === 2 ? 'separate' : 'collapse',
    'border-spacing': settings.style === 2 ? '0 8px' : undefined,
    background: settings.style === 2 ? 'transparent' : settings.backgroundColor,
    color: settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'border-radius': `${settings.radius}px`,
    'text-align': settings.align,
    overflow: 'hidden',
  };
}

function getTableCellStyle(kind: 'th' | 'td', options: WechatCopyOptions) {
  const settings = options.elements.table;
  const card = settings.style === 2;
  const themedHead = settings.style === 1;
  return {
    border: card ? '0' : '1px solid #d9e1ec',
    padding: '10px 12px',
    background: kind === 'th' ? (themedHead ? options.color : options.soft) : (card ? settings.backgroundColor : undefined),
    color: kind === 'th' ? (themedHead ? '#ffffff' : options.color) : settings.textColor,
    'border-bottom': card ? '1px solid #e5edf6' : undefined,
    'text-align': settings.align,
    'box-shadow': card ? '0 8px 20px rgba(15,23,42,.06)' : undefined,
  };
}

function getChartStyle(options: WechatCopyOptions) {
  const settings = options.elements.chart;
  return {
    margin: '20px 0',
    padding: settings.style === 2 ? '0' : '16px',
    border: settings.style === 2 ? '0' : `1px ${settings.style === 1 ? 'dashed' : 'solid'} ${mixHex(options.color, '#d8e0ec', 0.24)}`,
    'border-left': settings.style === 0 ? `5px solid ${options.color}` : undefined,
    'border-radius': `${settings.radius}px`,
    background: settings.style === 2 ? 'transparent' : settings.backgroundColor,
    color: settings.textColor,
    'font-size': `${settings.fontSize}px`,
    'text-align': settings.align,
    'box-shadow': settings.style === 0 ? '0 12px 26px rgba(15,23,42,.08)' : undefined,
  };
}

function getCopyListStyle(kind: 'ul' | 'ol', style: number) {
  if (kind === 'ul') {
    if (style === 2) return 'circle';
    if (style === 3 || style === 4) return 'none';
    return 'disc';
  }
  if (style === 1) return 'decimal-leading-zero';
  if (style === 2) return 'upper-roman';
  if (style === 3 || style === 4) return 'none';
  return 'decimal';
}

function applyCustomListMarkers(html: string, kind: 'ul' | 'ol', options: WechatCopyOptions) {
  const settings = options.elements[kind];
  if (settings.style !== 3 && settings.style !== 4) return html;
  const marker = settings.style === 3 ? '✓' : '★';
  const color = settings.style === 3 ? '#22a06b' : '#d97706';
  const markerHtml = `<span style="${toStyle({
    display: 'inline-block',
    width: '1.6em',
    'margin-left': '-1.6em',
    color,
    'font-weight': 900,
  })}">${marker}</span>`;
  const pattern = new RegExp(`<${kind} style="([^"]*)">([\\s\\S]*?)<\\/${kind}>`, 'g');
  return html.replace(pattern, (_, style: string, body: string) => {
    const markedBody = body.replace(/<li style="([^"]*)">/g, `<li style="$1;list-style:none;">${markerHtml}`);
    return `<${kind} style="${style}">${markedBody}</${kind}>`;
  });
}

function mixHex(from: string, to: string, amount: number) {
  const a = parseHexColor(from);
  const b = parseHexColor(to);
  if (!a || !b) return from;
  const mix = (x: number, y: number) => Math.round(x * amount + y * (1 - amount));
  return `#${[mix(a.r, b.r), mix(a.g, b.g), mix(a.b, b.b)].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

function transparentize(color: string, alpha: number) {
  const parsed = parseHexColor(color);
  if (!parsed) return color;
  return `rgba(${parsed.r},${parsed.g},${parsed.b},${alpha})`;
}

function parseHexColor(color: string) {
  const match = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  const hex = match[1].length === 3
    ? match[1].split('').map((char) => char + char).join('')
    : match[1];
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function toStyle(values: Record<string, string | number | undefined>) {
  return Object.entries(values)
    .filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '')
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}

function highlightCode(encodedCode: string, language: string) {
  const source = decodeHtml(encodedCode);
  const languageKey = language.toLowerCase();
  const keywordPattern = languageKey.includes('java')
    ? /\b(public|private|protected|class|interface|record|static|final|void|new|return|if|else|for|while|try|catch|throw|throws|extends|implements|import|package|String|int|long|boolean|double|var)\b/g
    : /\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|type|interface|class|new|console|log|true|false|null|undefined)\b/g;

  return source
    .split('\n')
    .map((line) => highlightLine(line, keywordPattern))
    .join('\n');
}

function highlightLine(line: string, keywordPattern: RegExp) {
  const tokens: Array<{ text: string; kind?: string }> = [];
  const pattern = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*|#.*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$-]*(?=\s*:)|[{}[\]():,.])/g;
  let cursor = 0;
  for (const match of line.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) tokens.push(...highlightKeywords(line.slice(cursor, index), keywordPattern));
    const text = match[0];
    tokens.push({ text, kind: getTokenKind(text) });
    cursor = index + text.length;
  }
  if (cursor < line.length) tokens.push(...highlightKeywords(line.slice(cursor), keywordPattern));
  return tokens.map(renderCodeToken).join('');
}

function highlightKeywords(text: string, keywordPattern: RegExp) {
  const tokens: Array<{ text: string; kind?: string }> = [];
  let cursor = 0;
  keywordPattern.lastIndex = 0;
  for (const match of text.matchAll(keywordPattern)) {
    const index = match.index ?? 0;
    if (index > cursor) tokens.push({ text: text.slice(cursor, index) });
    tokens.push({ text: match[0], kind: 'keyword' });
    cursor = index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor) });
  return tokens;
}

function getTokenKind(text: string) {
  if (text.startsWith('//') || text.startsWith('#')) return 'comment';
  if (/^["'`]/.test(text)) return 'string';
  if (/^\d/.test(text)) return 'number';
  if (/^[A-Za-z_$]/.test(text)) return 'property';
  return 'punctuation';
}

function renderCodeToken(token: { text: string; kind?: string }) {
  const text = escapeHtml(token.text);
  return token.kind ? `<span class="token ${token.kind}">${text}</span>` : text;
}

function decodeHtml(value: string) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/\n/g, '&#10;');
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return `Mermaid 渲染失败：${error.message}`;
  return 'Mermaid 渲染失败，请检查语法';
}

async function copyRichHtml(html: string, sourceElement: HTMLElement | null) {
  const copiedHtml = sourceElement?.innerHTML || html;
  const fullHtml = `<!doctype html><html><head><meta charset="utf-8"></head><body>${copiedHtml}</body></html>`;
  const text = sourceElement?.innerText || copiedHtml.replace(/<[^>]+>/g, '');

  const copiedByEvent = copyWithClipboardEvent(fullHtml, text, sourceElement);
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

  await navigator.clipboard.writeText(text);
}

function copyWithClipboardEvent(html: string, text: string, sourceElement: HTMLElement | null) {
  let copied = false;
  const onCopy = (event: ClipboardEvent) => {
    event.preventDefault();
    event.clipboardData?.setData('text/html', html);
    event.clipboardData?.setData('text/plain', text);
    copied = true;
  };

  const selection = window.getSelection();
  const range = sourceElement ? document.createRange() : null;
  if (sourceElement && range) {
    selection?.removeAllRanges();
    range.selectNodeContents(sourceElement);
    selection?.addRange(range);
  }
  document.addEventListener('copy', onCopy, { once: true });
  const commandCopied = document.execCommand('copy');
  document.removeEventListener('copy', onCopy);
  selection?.removeAllRanges();
  return copied && commandCopied;
}

function readStoredUser(): LoginUser | null {
  try {
    const raw = localStorage.getItem('wechat_theme_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LoginUser> & { id?: number | string };
    if (!parsed.token || !parsed.username) return null;
    const parsedId = typeof parsed.id === 'number' ? parsed.id : Number(parsed.id);
    return {
      token: parsed.token,
      id: Number.isFinite(parsedId) && parsedId > 0 ? parsedId : 1,
      username: parsed.username,
      displayName: parsed.displayName || parsed.username,
      role: parsed.role || 'ADMIN',
    };
  } catch {
    return null;
  }
}

function isThemeKey(value: unknown): value is ThemeKey {
  return value === 'custom' || Object.keys(themes).includes(String(value));
}

function isBackgroundKey(value: unknown): value is BackgroundKey {
  return typeof value === 'string' && value in backgroundMap;
}

function isElementSettingsRecord(value: unknown): value is Record<ElementKey, ElementSettings> {
  if (!value || typeof value !== 'object') return false;
  return (Object.keys(baseSettings) as ElementKey[]).every((key) => key in value);
}

function isWechatCopyOptions(value: unknown): value is WechatCopyOptions {
  if (!value || typeof value !== 'object') return false;
  const options = value as Partial<WechatCopyOptions>;
  return typeof options.color === 'string'
    && typeof options.soft === 'string'
    && typeof options.fontSize === 'number'
    && typeof options.lineHeight === 'number'
    && typeof options.textColor === 'string'
    && typeof options.background === 'string'
    && typeof options.padding === 'number'
    && typeof options.radius === 'number'
    && typeof options.codeHighlight === 'boolean'
    && isElementSettingsRecord(options.elements);
}

function cloneElementSettings(elements: Record<ElementKey, ElementSettings>) {
  return Object.fromEntries(
    (Object.entries(elements) as Array<[ElementKey, ElementSettings]>).map(([key, value]) => [key, { ...value }])
  ) as Record<ElementKey, ElementSettings>;
}

function cloneCopyOptions(options: WechatCopyOptions): WechatCopyOptions {
  return {
    ...options,
    elements: cloneElementSettings(options.elements),
  };
}

function getAppRoute(hash: string): AppRoute {
  const clean = hash.split('?')[0];
  if (clean === '#/editor' || clean === '') return clean === '' ? 'dashboard' : 'editor';
  if (clean === '#/style-learning') return 'style-learning';
  if (clean === '#/articles') return 'articles';
  if (clean === '#/templates') return 'templates';
  if (clean === '#/accounts') return 'accounts';
  if (clean === '#/publish-records') return 'publish-records';
  return 'dashboard';
}

function getEditorArticleId(hash: string) {
  const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  if (!query) return '';
  const params = new URLSearchParams(query);
  return params.get('articleId') || params.get('id') || '';
}

function getRouteTitle(route: AppRoute) {
  const titles: Record<AppRoute, string> = {
    dashboard: '运营工作台',
    editor: '排版编辑',
    'style-learning': '样式学习',
    articles: '文章库',
    templates: '模板中心',
    accounts: '公众号配置',
    'publish-records': '发布记录',
  };
  return titles[route];
}

function getRouteEyebrow(route: AppRoute) {
  if (route === 'editor') return '内容生产';
  if (route === 'style-learning') return '增长研究';
  if (route === 'accounts' || route === 'publish-records') return '发布配置';
  return '公众号全流程';
}

function findName<T extends { id: string; name: string }>(rows: T[], id: string, fallback: string) {
  return rows.find((row) => row.id === id)?.name || fallback;
}

function inferTitle(markdownText: string) {
  const heading = markdownText.split('\n').find((line) => line.trim().startsWith('# '));
  return heading ? heading.replace(/^#\s+/, '').trim().slice(0, 80) : '未命名文章';
}

function formatDate(value: string) {
  if (!value) return '刚刚';
  return new Date(value).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
