import { Suspense, lazy, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BookOpenText, Camera, CheckCircle2, ChevronDown, ChevronUp, Clock3, Copy, Download, Eye, EyeOff, FileCode2, Image, LayoutDashboard, Library, Link2, List, ListOrdered, Loader2, LogIn, LogOut, Monitor, Palette, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Pilcrow, Plus, Quote, RefreshCw, Save, Search, Send, Settings, Smartphone, Star, Table2, Trash2, Type, User } from 'lucide-react';
import { Button, Card, Col, Empty, List as AntList, Progress, Row, Skeleton, Space, Statistic, Tag, Typography } from 'antd';
import { Editor } from '@bytemd/react';
import type { BytemdEditorContext, BytemdPlugin } from 'bytemd';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import gfm from '@bytemd/plugin-gfm';
import gfmLocale from '@bytemd/plugin-gfm/locales/zh_Hans.json';
import highlight from '@bytemd/plugin-highlight';
import bytemdLocale from 'bytemd/locales/zh_Hans.json';
import 'bytemd/dist/index.css';
import { marked } from 'marked';
import TurndownService from 'turndown';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import { apiDelete, apiGet, apiPost, apiPostForm, assetUrl, getAnnouncements, getApiErrorMessage, type SystemAnnouncement } from './api';
import { ConfirmDialog } from './components/ConfirmDialog';

const StyleLearningPage = lazy(() => import('./pages/StyleLearningPage').then((module) => ({ default: module.StyleLearningPage })));
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage').then((module) => ({ default: module.AnnouncementsPage })));
const announcementsEnabledInUi = false;
const bytemdPlugins = [
  gfm({ locale: gfmLocale }),
  highlight(),
];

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
  uuid?: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: string;
};

type AuthMode = 'login' | 'register';

type AuthForm = {
  email: string;
  password: string;
  displayName: string;
};

type ProfileForm = {
  displayName: string;
  avatarUrl: string;
  password: string;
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
  cover: string;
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

type FileUploadResult = {
  url: string;
  path?: string;
  name?: string;
  size?: number;
  contentType?: string;
};

type WechatImageMaterial = {
  id: string;
  userId: number;
  accountId: string;
  usageType: 'content' | 'cover';
  originalName: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
  mediaId: string;
  wechatUrl: string;
  previewUrl: string;
  displayStatus: string;
  probeMessage: string;
  createdAt: string;
  updatedAt: string;
};

type DeleteTarget =
  | { kind: 'article'; item: SavedArticle }
  | { kind: 'template'; item: ArticleTemplate }
  | { kind: 'account'; item: WechatAccountConfig }
  | { kind: 'publishRecord'; item: PublishRecord }
  | { kind: 'wechatImage'; item: WechatImageMaterial };

type AppRoute = 'dashboard' | 'editor' | 'style-learning' | 'articles' | 'article-preview' | 'templates' | 'materials' | 'accounts' | 'publish-records' | 'announcements' | 'profile' | 'guide' | 'login' | 'register';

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
  { route: 'editor', hash: '#/editor', label: '排版编辑', icon: <Palette size={18} /> },
  { route: 'articles', hash: '#/articles', label: '文章库', icon: <Library size={18} /> },
  { route: 'templates', hash: '#/templates', label: '模板中心', icon: <FileCode2 size={18} /> },
  { route: 'materials', hash: '#/materials', label: '素材库', icon: <Image size={18} /> },
  { route: 'publish-records', hash: '#/publish-records', label: '发布记录', icon: <Clock3 size={18} /> },
  ...(announcementsEnabledInUi ? [{ route: 'announcements' as const, hash: '#/announcements', label: '系统公告', icon: <Bell size={18} /> }] : []),
  { route: 'guide', hash: '#/guide', label: '使用说明', icon: <BookOpenText size={18} /> },
];

const mobilePreviewMinWidth = 423;
const settingsMinWidth = 380;
const settingsCollapsedWidth = 64;
const editorMinWidth = 80;
const dividerWidth = 8;

function createDefaultDesktopPreviewWidth() {
  if (typeof window === 'undefined') return 960;
  return Math.max(mobilePreviewMinWidth, window.innerWidth - editorMinWidth - dividerWidth - settingsCollapsedWidth);
}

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
  const [desktopPreviewWidth, setDesktopPreviewWidth] = useState(createDefaultDesktopPreviewWidth);
  const [selectedElement, setSelectedElement] = useState<ElementKey>('body');
  const [elementSettings, setElementSettings] = useState(baseSettings);
  const [lineGap, setLineGap] = useState(1);
  const [background, setBackground] = useState<BackgroundKey>('white');
  const [contentPadding, setContentPadding] = useState(16);
  const [radius, setRadius] = useState(0);
  const [codeHighlight, setCodeHighlight] = useState(true);
  const [copied, setCopied] = useState(false);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [user, setUser] = useState<LoginUser | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loginForm, setLoginForm] = useState<AuthForm>({ email: 'admin@example.com', password: 'admin123', displayName: '' });
  const [loginLoading, setLoginLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm>(() => createProfileForm(null));
  const [templates, setTemplates] = useState<ArticleTemplate[]>([]);
  const [accounts, setAccounts] = useState<WechatAccountConfig[]>([]);
  const [wechatImages, setWechatImages] = useState<WechatImageMaterial[]>([]);
  const [articles, setArticles] = useState<SavedArticle[]>([]);
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [publishRecords, setPublishRecords] = useState<PublishRecord[]>([]);
  const [visibleAnnouncements, setVisibleAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [announcementUnreadCount, setAnnouncementUnreadCount] = useState(0);
  const [templateName, setTemplateName] = useState('我的排版模板');
  const [saveThemeOpen, setSaveThemeOpen] = useState(false);
  const [saveThemeForm, setSaveThemeForm] = useState({ name: '我的排版主题', description: '' });
  const [saveThemeLoading, setSaveThemeLoading] = useState(false);
  const [accountForm, setAccountForm] = useState(() => createEmptyAccountForm(user));
  const [articleMeta, setArticleMeta] = useState({ title: '未命名文章', digest: '', author: '', cover: '' });
  const [articleMetaCollapsed, setArticleMetaCollapsed] = useState(false);
  const [articleMetaHeight, setArticleMetaHeight] = useState(212);
  const [articleMetaResizeDragging, setArticleMetaResizeDragging] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [globalAction, setGlobalAction] = useState('');
  const [imageAction, setImageAction] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [sideNavCollapsed, setSideNavCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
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
  const profileInitial = (user?.displayName || user?.email || user?.username || '').slice(0, 1).toUpperCase();
  const hasConfiguredWechatAccount = Boolean(selectedAccountId && accounts.some((account) => account.id === selectedAccountId));
  const workspacePending = useDelayedFlag(workspaceLoading, 180);
  const profilePending = useDelayedFlag(profileLoading, 180);

  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useEffect(() => {
    const savedUser = readStoredUser();
    if (savedUser) {
      setUser(savedUser);
      setProfileForm(createProfileForm(savedUser));
      setAccountForm(createEmptyAccountForm(savedUser));
      void restoreSessionFromToken();
    }
  }, []);

  useEffect(() => {
    if (appRoute === 'profile' && user) {
      void loadProfileData();
    }
  }, [appRoute, user]);

  useEffect(() => {
    if (!user) {
      resetUserScopedWorkspace(null);
      return;
    }
    void loadWorkspaceData();
  }, [user?.id]);

  useEffect(() => {
    if (appRoute !== 'editor') {
      setSelectionBox(null);
    }
  }, [appRoute]);

  useEffect(() => {
    if (route.split('?')[0] === '#/accounts') {
      navigateTo('#/profile');
      setProfileMessage('公众号配置已迁移到个人主页。');
    }
  }, [route]);

  useEffect(() => {
    if (appRoute === 'login' || appRoute === 'register') {
      setAuthMode(appRoute);
    }
  }, [appRoute]);

  useEffect(() => {
    if (!announcementsEnabledInUi) return;
    void loadVisibleAnnouncements();
  }, []);

  useEffect(() => {
    if (appRoute === 'announcements') {
      markVisibleAnnouncementsRead(visibleAnnouncements);
      setAnnouncementUnreadCount(0);
    }
  }, [appRoute, visibleAnnouncements]);

  useEffect(() => {
    if (!profileMessage) return undefined;
    const timer = window.setTimeout(() => setProfileMessage(''), 2400);
    return () => window.clearTimeout(timer);
  }, [profileMessage]);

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
      return;
    }
    if (!firstAccount && selectedAccountId) {
      setSelectedAccountId('');
      setAccountForm(createEmptyAccountForm(user));
    }
  }, [accounts, selectedAccountId, user]);

  useEffect(() => {
    if (!selectedAccountId) {
      setWechatImages([]);
      return;
    }
    void loadWechatImages(selectedAccountId);
  }, [selectedAccountId]);

  function navigateTo(nextRoute: string) {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
  }

  function openLoginPage(mode: AuthMode = 'login') {
    setAuthMode(mode);
    navigateTo(mode === 'register' ? '#/register' : '#/login');
  }

  function runGlobalSearch() {
    const query = globalSearch.trim().toLowerCase();
    if (!query) {
      setProfileMessage('输入“文章、模板、公众号、发布、样式、编辑”等关键词可快速跳转。');
      return;
    }
    if (['账号', '配置', 'appsecret', 'appid'].some((item) => query.includes(item))) {
      navigateTo('#/profile');
      setProfileMessage('已打开个人主页，可在公众号配置页签维护。');
      return;
    }
    if (query.includes('公众号')) {
      navigateTo('#/profile');
      setProfileMessage('已打开个人主页，可在公众号配置页签维护。');
      return;
    }
    if (['草稿', '推送', '发布'].some((item) => query.includes(item))) {
      navigateTo('#/publish-records');
      setProfileMessage('已打开发布记录。');
      return;
    }
    const matched = navItems.find((item) => item.label.toLowerCase().includes(query) || item.hash.toLowerCase().includes(query));
    if (matched) {
      navigateTo(matched.hash);
      setProfileMessage(`已打开：${matched.label}`);
      return;
    }
    setProfileMessage('没有找到匹配功能，可试试：文章、模板、公众号、发布、样式。');
  }

  function handleGlobalSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runGlobalSearch();
  }

  async function handleAuthSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationMessage = validateAuthForm(loginForm, authMode);
    if (validationMessage) {
      setProfileMessage(validationMessage);
      return;
    }
    setLoginLoading(true);
    setProfileMessage('');
    try {
      const path = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body = authMode === 'register'
        ? loginForm
        : { email: loginForm.email, password: loginForm.password };
      const nextUser = await apiPost<LoginUser>(path, body);
      persistLoginUser(nextUser);
      setUser(nextUser);
      setProfileForm(createProfileForm(nextUser));
      navigateTo('#/profile');
      setProfileMessage(authMode === 'register' ? '注册成功，已进入个人主页。' : '登录成功，已进入个人主页。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, authMode === 'register' ? '注册失败' : '登录失败'));
    } finally {
      setLoginLoading(false);
    }
  }

  async function restoreSessionFromToken() {
    try {
      const nextUser = await apiGet<LoginUser>('/api/auth/session');
      persistLoginUser(nextUser);
      setUser(nextUser);
      setProfileForm(createProfileForm(nextUser));
      setAccountForm(createEmptyAccountForm(nextUser));
    } catch {
      clearStoredLogin();
      setUser(null);
      resetUserScopedWorkspace(null);
    }
  }

  function logout() {
    if (user) {
      void apiPost<void>(`/api/auth/logout?userId=${encodeURIComponent(user.id)}`, {}).catch(() => undefined);
    }
    clearStoredLogin();
    setUser(null);
    navigateTo('#/');
    setProfileForm(createProfileForm(null));
    resetUserScopedWorkspace(null);
    setProfileMessage('已退出登录。');
  }

  async function saveProfile() {
    if (!user) {
      setProfileMessage('请先登录后再修改个人信息。');
      return;
    }
    const validationMessage = validateProfileForm(profileForm);
    if (validationMessage) {
      setProfileMessage(validationMessage);
      return;
    }
    setProfileSaving(true);
    setProfileMessage('');
    try {
      const nextUser = await apiPost<LoginUser>(`/api/auth/profile?userId=${encodeURIComponent(user.id)}`, profileForm);
      persistLoginUser(nextUser);
      setUser(nextUser);
      setProfileForm(createProfileForm(nextUser));
      setAccountForm((prev) => ({ ...prev, author: prev.author || nextUser.displayName || nextUser.email || nextUser.username }));
      setProfileMessage('个人信息已更新。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '个人信息保存失败'));
    } finally {
      setProfileSaving(false);
    }
  }

  function resetUserScopedWorkspace(nextUser: LoginUser | null) {
    setTemplates([]);
    setAccounts([]);
    setWechatImages([]);
    setArticles([]);
    setDashboard(null);
    setPublishRecords([]);
    setSelectedTemplateId('');
    setSelectedAccountId('');
    setAccountForm(createEmptyAccountForm(nextUser));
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
      setAccounts(filterDefaultPlaceholderAccounts(accountRows));
      setArticles(articleRows);
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '个人主页数据加载失败'));
    } finally {
      setProfileLoading(false);
    }
  }

  async function loadWorkspaceData() {
    setWorkspaceLoading(true);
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
      setAccounts(filterDefaultPlaceholderAccounts(accountRows));
      setArticles(articleRows);
      setPublishRecords(recordRows);
    } catch (error) {
      if (!isNetworkUnavailable(error)) {
        setProfileMessage(getApiErrorMessage(error, '工作台数据加载失败'));
      }
    } finally {
      setWorkspaceLoading(false);
    }
  }

  async function loadVisibleAnnouncements() {
    try {
      const settings = await getAnnouncements();
      const rows = settings.enabled ? settings.announcements || [] : [];
      setVisibleAnnouncements(rows);
      setAnnouncementUnreadCount(getUnreadAnnouncementCountFromStorage(rows));
    } catch {
      setVisibleAnnouncements([]);
      setAnnouncementUnreadCount(0);
    }
  }

  function refreshDashboardStats(patch: Partial<DashboardStats>) {
    const stats = summarizeArticles(articles);
    setDashboard((prev) => ({
      articleCount: stats.total,
      draftCount: stats.draft,
      publishedCount: stats.published,
      accountCount: accounts.length,
      templateCount: templates.length,
      ...prev,
      ...patch,
    }));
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

  function wechatImageListPath(accountId: string) {
    return `/api/accounts/${encodeURIComponent(accountId)}/wechat-images?userId=${encodeURIComponent(currentUserId())}`;
  }

  function currentUserId() {
    return user?.id || 0;
  }

  async function loadWechatImages(accountId = selectedAccountId) {
    if (!accountId) return;
    try {
      const rows = await apiGet<WechatImageMaterial[]>(wechatImageListPath(accountId));
      setWechatImages(rows);
    } catch (error) {
      if (!isNetworkUnavailable(error)) {
        setProfileMessage(getApiErrorMessage(error, '微信图片素材加载失败'));
      }
    }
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
      openLoginPage();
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
      setTemplates((prev) => defaultTemplate ? markDefaultTemplate(prev, saved) : upsertById(prev, saved));
      refreshDashboardStats({ templateCount: upsertById(templates, saved).length });
      setProfileMessage(defaultTemplate ? '默认模板已更新。' : '当前排版参数已保存为模板。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, defaultTemplate ? '默认模板设置失败' : '模板保存失败'));
    } finally {
      setGlobalAction('');
    }
  }

  async function setDefaultTemplate(template: ArticleTemplate) {
    if (!user) {
      openLoginPage();
      setProfileMessage('请先登录后再设置默认模板。');
      return;
    }
    setGlobalAction(`defaultTemplate:${template.id}`);
    setProfileMessage('');
    try {
      const saved = await apiPost<ArticleTemplate>('/api/templates', {
        id: template.id,
        userId: currentUserId(),
        name: template.name,
        description: template.description || '',
        theme: template.theme,
        settings: template.settings,
        defaultTemplate: true,
      });
      setSelectedTemplateId(saved.id);
      setTemplateName(saved.name);
      setTemplates((prev) => markDefaultTemplate(prev, saved));
      setProfileMessage(`默认模板已设置为：${saved.name}`);
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '默认模板设置失败'));
    } finally {
      setGlobalAction('');
    }
  }

  async function saveCurrentTheme() {
    if (!user) {
      openLoginPage();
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
      setTemplates((prev) => upsertById(prev, saved));
      refreshDashboardStats({ templateCount: upsertById(templates, saved).length });
      setSaveThemeOpen(false);
      setSaveThemeForm({ name: '我的排版主题', description: '' });
      setProfileMessage(`主题已保存：${saved.name}`);
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '主题保存失败'));
    } finally {
      setSaveThemeLoading(false);
    }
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
      openLoginPage();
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
      const nextAccounts = filterDefaultPlaceholderAccounts([saved]);
      setAccounts(nextAccounts);
      refreshDashboardStats({ accountCount: nextAccounts.length });
      setProfileMessage('公众号配置已保存，可用于自动推送草稿箱。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '公众号配置保存失败'));
    } finally {
      setGlobalAction('');
    }
  }

  async function uploadAccountCover(file: File) {
    if (!user) {
      openLoginPage();
      setProfileMessage('请先登录后再上传封面。');
      return;
    }
    if (!accountForm.id) {
      setProfileMessage('请先保存公众号配置，再上传封面到公众号素材库。');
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
      setProfileMessage(getApiErrorMessage(error, '封面上传失败'));
    } finally {
      setGlobalAction('');
    }
  }

  async function uploadProfileAvatar(file: File) {
    if (!user) {
      openLoginPage();
      setProfileMessage('请先登录后再上传头像。');
      return;
    }
    setGlobalAction('avatar');
    setProfileMessage('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('directory', 'avatars');
      const result = await apiPostForm<FileUploadResult>('/api/files/upload', formData);
      setProfileForm((prev) => ({ ...prev, avatarUrl: result.url || '' }));
      setProfileMessage('头像已上传，请保存个人信息后生效。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '头像上传失败'));
    } finally {
      setGlobalAction('');
    }
  }

  async function uploadWechatImage(file: File, usageType: 'content' | 'cover') {
    if (!user) {
      openLoginPage();
      setProfileMessage('请先登录后再上传微信图片。');
      return;
    }
    if (!selectedAccountId) {
      setProfileMessage('请先配置微信公众号，再上传图片到公众号素材库。');
      return;
    }
    setImageAction(usageType);
    setProfileMessage('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const material = await apiPostForm<WechatImageMaterial>(
        `/api/accounts/${selectedAccountId}/wechat-images?userId=${encodeURIComponent(currentUserId())}&usageType=${usageType}`,
        formData
      );
      setWechatImages((prev) => upsertById(prev, material));
      setProfileMessage(usageType === 'cover' ? '封面图已上传到微信永久素材。' : '正文图已上传到微信图文图片存储。');
      if (usageType === 'cover' && material.mediaId) {
        setAccountForm((prev) => ({ ...prev, defaultThumbMediaId: material.mediaId }));
      }
      void probeWechatImage(material);
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '微信图片上传失败'));
    } finally {
      setImageAction('');
    }
  }

  async function uploadArticleCover(file: File) {
    if (!user) {
      openLoginPage();
      setProfileMessage('请先登录后再上传文章封面。');
      return;
    }
    if (!selectedAccountId) {
      setProfileMessage('请先配置微信公众号，再上传文章封面到公众号素材库。');
      return;
    }
    setImageAction('article-cover');
    setProfileMessage('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const material = await apiPostForm<WechatImageMaterial>(
        `/api/accounts/${selectedAccountId}/wechat-images?userId=${encodeURIComponent(currentUserId())}&usageType=cover`,
        formData
      );
      setWechatImages((prev) => upsertById(prev, material));
      setArticleMeta((prev) => ({ ...prev, cover: material.mediaId || material.previewUrl || material.wechatUrl }));
      setProfileMessage('文章封面已上传，保存后会写入文章库。');
      void probeWechatImage(material);
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '文章封面上传失败'));
    } finally {
      setImageAction('');
    }
  }

  async function uploadPastedImageToWechat(file: File) {
    if (!user) {
      openLoginPage();
      throw new Error('请先登录后再粘贴上传图片。');
    }
    if (!selectedAccountId) {
      throw new Error('请先配置微信公众号，再上传正文图片到公众号素材库。');
    }
    const formData = new FormData();
    formData.append('file', ensureImageFilename(file));
    const material = await apiPostForm<WechatImageMaterial>(
      `/api/accounts/${selectedAccountId}/wechat-images?userId=${encodeURIComponent(currentUserId())}&usageType=content`,
      formData
    );
    setWechatImages((prev) => upsertById(prev, material));
    void probeWechatImage(material);
    if (!material.wechatUrl) {
      throw new Error('微信图片上传成功但未返回正文图片 URL。');
    }
    return material.wechatUrl;
  }

  async function updateWechatImageProbe(id: string, displayStatus: string, probeMessage: string) {
    try {
      const updated = await apiPost<WechatImageMaterial>(`/api/wechat-images/${id}/probe`, { displayStatus, probeMessage });
      setWechatImages((prev) => upsertById(prev, updated));
    } catch {
      setWechatImages((prev) => prev.map((item) => item.id === id ? { ...item, displayStatus, probeMessage } : item));
    }
  }

  async function probeWechatImage(material: WechatImageMaterial) {
    if (!material.wechatUrl) {
      await updateWechatImageProbe(material.id, material.previewUrl ? 'proxy_preview_ok' : 'unchecked', material.mediaId ? '封面图使用 media_id，网站预览走后端代理。' : '等待探测');
      return;
    }
    const result = await testImageDisplay(material.wechatUrl);
    if (result.ok) {
      await updateWechatImageProbe(material.id, 'wechat_url_ok', `微信 URL 可显示：${result.width}x${result.height}`);
      return;
    }
    const proxyResult = await testImageDisplay(material.previewUrl);
    await updateWechatImageProbe(
      material.id,
      proxyResult.ok ? 'proxy_preview_ok' : result.status,
      proxyResult.ok ? `微信 URL 直连受限，代理预览可显示：${proxyResult.width}x${proxyResult.height}` : result.message
    );
  }

  async function saveArticleDraft() {
    if (!user) {
      openLoginPage();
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
        cover: articleMeta.cover,
        status: 'DRAFT',
        author: articleMeta.author || user.displayName || user.email || user.username,
        templateId: selectedTemplateId,
        accountId: selectedAccountId,
        sourceUrl: '',
        styleTemplateId: selectedTemplateId,
      });
      setCurrentArticleId(saved.id);
      setArticleMeta({ title: saved.title, digest: saved.digest, author: saved.author, cover: saved.cover || '' });
      const nextArticles = upsertById(articles, saved);
      const stats = summarizeArticles(nextArticles);
      setArticles(nextArticles);
      refreshDashboardStats({
        articleCount: stats.total,
        draftCount: stats.draft,
        publishedCount: stats.published,
      });
      setProfileMessage('文章已保存到暂存列表。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '文章暂存失败'));
    } finally {
      setGlobalAction('');
    }
  }

  function requestDelete(target: DeleteTarget) {
    if (deletingId) return;
    setDeleteTarget(target);
  }

  async function confirmDeleteTarget() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'article') {
      await deleteArticle(deleteTarget.item);
    } else if (deleteTarget.kind === 'template') {
      await deleteTemplate(deleteTarget.item);
    } else if (deleteTarget.kind === 'account') {
      await deleteAccount(deleteTarget.item);
    } else if (deleteTarget.kind === 'publishRecord') {
      await deletePublishRecord(deleteTarget.item);
    } else {
      await deleteWechatImage(deleteTarget.item);
    }
  }

  function getDeleteDialogCopy(target: DeleteTarget | null) {
    if (!target) {
      return { title: '', description: '' };
    }
    if (target.kind === 'article') {
      return { title: '删除文章', description: `确定删除文章“${target.item.title}”吗？删除后不可恢复。` };
    }
    if (target.kind === 'template') {
      return { title: '删除模板', description: `确定删除模板“${target.item.name}”吗？删除后不可恢复。` };
    }
    if (target.kind === 'account') {
      return { title: '删除公众号配置', description: `确定删除公众号配置“${target.item.name}”吗？删除后不可恢复。` };
    }
    if (target.kind === 'publishRecord') {
      return { title: '删除发布记录', description: `确定删除发布记录“${target.item.title}”吗？删除后不可恢复。` };
    }
    return { title: '删除图片素材', description: `确定删除图片素材“${target.item.originalName || target.item.id}”吗？删除后不可恢复。` };
  }

  async function deleteArticle(article: SavedArticle) {
    if (deletingId) return;
    setDeletingId(article.id);
    setProfileMessage('');
    try {
      await apiDelete(`/api/articles/${article.id}`);
      if (currentArticleId === article.id) setCurrentArticleId('');
      const nextArticles = articles.filter((item) => item.id !== article.id);
      const stats = summarizeArticles(nextArticles);
      setArticles(nextArticles);
      refreshDashboardStats({
        articleCount: stats.total,
        draftCount: stats.draft,
        publishedCount: stats.published,
      });
      setProfileMessage('文章已删除。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '文章删除失败'));
    } finally {
      setDeletingId('');
      setDeleteTarget(null);
    }
  }

  async function deleteTemplate(template: ArticleTemplate) {
    if (deletingId) return;
    setDeletingId(template.id);
    setProfileMessage('');
    try {
      await apiDelete(`/api/templates/${template.id}`);
      if (selectedTemplateId === template.id) setSelectedTemplateId('');
      const nextTemplates = templates.filter((item) => item.id !== template.id);
      setTemplates(nextTemplates);
      refreshDashboardStats({ templateCount: nextTemplates.length });
      setProfileMessage('模板已删除。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '模板删除失败'));
    } finally {
      setDeletingId('');
      setDeleteTarget(null);
    }
  }

  async function deleteAccount(account: WechatAccountConfig) {
    if (deletingId) return;
    setDeletingId(account.id);
    setProfileMessage('');
    try {
      await apiDelete(`/api/accounts/${account.id}`);
      if (selectedAccountId === account.id) {
        setSelectedAccountId('');
        setAccountForm(createEmptyAccountForm(user));
      }
      const nextAccounts = filterDefaultPlaceholderAccounts(accounts.filter((item) => item.id !== account.id));
      setAccounts(nextAccounts);
      refreshDashboardStats({ accountCount: nextAccounts.length });
      setProfileMessage('公众号配置已删除。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '公众号配置删除失败'));
    } finally {
      setDeletingId('');
      setDeleteTarget(null);
    }
  }

  async function deletePublishRecord(record: PublishRecord) {
    if (deletingId) return;
    setDeletingId(record.id);
    setProfileMessage('');
    try {
      await apiDelete(`/api/drafts/records/${record.id}`);
      setPublishRecords((prev) => prev.filter((item) => item.id !== record.id));
      setProfileMessage('发布记录已删除。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '发布记录删除失败'));
    } finally {
      setDeletingId('');
      setDeleteTarget(null);
    }
  }

  async function deleteWechatImage(material: WechatImageMaterial) {
    if (deletingId) return;
    setDeletingId(material.id);
    setProfileMessage('');
    try {
      await apiDelete(`/api/wechat-images/${material.id}`);
      setWechatImages((prev) => prev.filter((item) => item.id !== material.id));
      if ([material.mediaId, material.wechatUrl, material.previewUrl].some((value) => value && value === accountForm.defaultThumbMediaId)) {
        setAccountForm((prev) => ({ ...prev, defaultThumbMediaId: '' }));
      }
      setProfileMessage('微信图片素材已删除。');
    } catch (error) {
      setProfileMessage(getApiErrorMessage(error, '微信图片素材删除失败'));
    } finally {
      setDeletingId('');
      setDeleteTarget(null);
    }
  }

  function applyArticleToEditor(article: SavedArticle) {
    setCurrentArticleId(article.id);
    setMarkdown(article.markdown);
    setArticleMeta({ title: article.title, digest: article.digest, author: article.author, cover: article.cover || '' });
    setSelectedTemplateId(article.styleTemplateId || article.templateId);
    setSelectedAccountId(article.accountId);
  }

  function loadArticle(article: SavedArticle) {
    applyArticleToEditor(article);
    navigateTo(`#/editor?articleId=${encodeURIComponent(article.id)}`);
  }

  function previewArticle(article: SavedArticle) {
    if (article.accountId && article.accountId !== selectedAccountId) {
      setSelectedAccountId(article.accountId);
    }
    navigateTo(`#/articles/preview?articleId=${encodeURIComponent(article.id)}`);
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
        if (!cancelled) setProfileMessage(getApiErrorMessage(error, '文章内容回显失败'));
      });
    return () => {
      cancelled = true;
    };
  }, [appRoute, articles, currentArticleId, route]);

  async function publishArticle(article: SavedArticle, template?: ArticleTemplate): Promise<PublishDraftResult> {
    if (!user) {
      openLoginPage();
      throw new Error('请先登录');
    }
    setProfileMessage('');
    const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
    const accountId = article.accountId || selectedAccountId;
    if (!article.markdown.trim()) throw new Error('文章正文为空，请先编辑内容。');
    if (!templateId) throw new Error('请先选择或保存一个排版模板。');
    if (!accountId) throw new Error('请先配置公众号账号，再推送草稿箱。');
    const contentHtml = renderArticleWithTemplate(article.markdown, template);
    const result = await apiPost<PublishDraftResult>(`/api/articles/${article.id}/publish`, {
      userId: currentUserId(),
      accountId,
      templateId,
      thumbMediaId: article.cover || '',
      contentHtml,
    });
    setProfileMessage(buildPublishMessage(result, article.title));
    const publishedArticle = { ...article, status: 'PUBLISHED', accountId, templateId, styleTemplateId: templateId };
    const nextArticles = upsertById(articles, publishedArticle);
    const stats = summarizeArticles(nextArticles);
    setArticles(nextArticles);
    setPublishRecords((prev) => [
      {
        id: result.recordId,
        userId: currentUserId(),
        articleId: article.id,
        title: article.title,
        accountId,
        templateId,
        status: result.status,
        draftMediaId: result.mediaId,
        message: result.message,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    refreshDashboardStats({ articleCount: stats.total, draftCount: stats.draft, publishedCount: stats.published });
    return result;
  }

  const deferredMarkdown = useDeferredValue(markdown);
  const editorActive = appRoute === 'editor';
  const previewMarkdown = editorActive ? deferredMarkdown : '';
  const previewHtml = useMemo(() => decorateHtml(marked.parse(previewMarkdown) as string), [previewMarkdown]);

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
  const richArticleHtml = useMemo(() => editorActive ? buildWechatHtml(previewHtml, copyOptions) : '', [copyOptions, editorActive, previewHtml]);
  const previewArticleHtml = useMemo(() => replaceWechatImageUrlsForPreview(richArticleHtml, wechatImages), [richArticleHtml, wechatImages]);
  const articlePreviewId = getArticlePreviewId(route);
  const previewingArticle = appRoute === 'article-preview'
    ? articles.find((article) => article.id === articlePreviewId) || null
    : null;

  useEffect(() => {
    if (!editorActive) return;
    setSelectionBox(null);
  }, [device, editorActive, previewArticleHtml]);

  useEffect(() => {
    if (!editorActive) return;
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
  }, [activeTheme.color, activeTheme.soft, editorActive, elementSettings.chart.backgroundColor, elementSettings.chart.textColor, previewArticleHtml, richArticleHtml]);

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

  function dragArticleMetaResize(startY: number) {
    const articleMetaMinHeight = 48;
    const articleMetaAutoCollapseHeight = 72;
    const articleMetaMaxHeight = Math.max(280, Math.floor(window.innerHeight * 0.72));
    const startHeight = articleMetaCollapsed ? articleMetaMinHeight : articleMetaHeight;
    setArticleMetaCollapsed(false);
    setArticleMetaResizeDragging(true);
    function move(event: MouseEvent) {
      const nextHeight = clamp(startHeight + event.clientY - startY, articleMetaMinHeight, articleMetaMaxHeight);
      setArticleMetaHeight(nextHeight);
      setArticleMetaCollapsed(nextHeight <= articleMetaAutoCollapseHeight);
    }
    function onResizeEnd() {
      setArticleMetaResizeDragging(false);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', onResizeEnd);
    }
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', onResizeEnd);
  }

  function switchDevice(nextDevice: DeviceMode) {
    if (nextDevice === device) return;
    if (nextDevice === 'desktop') {
      setDesktopPreviewWidth(getMaxPreviewWidth(settingsCollapsed));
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
      setProfileMessage(getApiErrorMessage(error, '复制到公众号失败'));
    } finally {
      copyNode.remove();
      setGlobalAction('');
    }
  }

  const editorPage = editorActive ? (
    <main ref={editorWorkspaceRef} className="workspace editorWorkspace" style={gridStyle}>
      <section className="editorPane">
        <ArticleMetaBar
          meta={articleMeta}
          cover={resolveCoverPreview(articleMeta.cover, wechatImages)}
          collapsed={articleMetaCollapsed}
          height={articleMetaHeight}
          resizing={articleMetaResizeDragging}
          uploading={imageAction === 'article-cover'}
          saving={globalAction === 'article'}
          hasConfiguredWechatAccount={hasConfiguredWechatAccount}
          onMetaChange={setArticleMeta}
          onUploadCover={(file) => void uploadArticleCover(file)}
          onConfigureAccount={() => navigateTo('#/accounts')}
          onSave={() => void saveArticleDraft()}
          onToggleCollapse={() => setArticleMetaCollapsed((collapsed) => !collapsed)}
          onResizeStart={dragArticleMetaResize}
        />
        <MarkdownEditor
          value={markdown}
          onChange={setMarkdown}
          onUploadPastedImage={(file) => uploadPastedImageToWechat(file)}
        />
      </section>

      <Divider label="调整预览宽度" onMouseDown={(x) => dragDivider('left', x)} />

      <section className="previewPane">
        <PaneHeader
          icon={<Smartphone size={22} />}
          title="预览效果"
          action={(
            <div className="previewHeaderActions">
              <DeviceSwitch device={device} setDevice={switchDevice} />
              <button className="copyButton secondary small" onClick={() => setSaveThemeOpen(true)}><Save size={18} />保存主题</button>
              <button className="copyButton small" onClick={copyHtml} disabled={globalAction === 'copy'}>{globalAction === 'copy' ? <Loader2 className="spin" size={18} /> : <Copy size={18} />}{copied ? '已复制' : '复制到公众号'}</button>
            </div>
          )}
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
                dangerouslySetInnerHTML={{ __html: previewArticleHtml }}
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
                className="iconButton settingsPaneToggleButton"
                type="button"
                title={settingsCollapsed ? '展开主题定制' : '收起主题定制'}
                aria-label={settingsCollapsed ? '展开主题定制' : '收起主题定制'}
                onClick={() => setSettingsCollapsed((collapsed) => !collapsed)}
              >
                {settingsCollapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
              </button>
            </div>
          )}
        />

        {settingsCollapsed && <p className="settingsCollapsedHint">可在这里修改主题色</p>}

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
          <div className="settingGroupHeader">
            <h2>自定义样式 <span>{elementNames[selectedElement]}</span></h2>
          </div>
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
  ) : null;

  const pageContent = appRoute === 'editor' ? editorPage : (
    <Suspense fallback={<PageLoading />}>
      {appRoute === 'dashboard' && (
        <DashboardPage
          dashboard={dashboard}
          articles={articles}
          templates={templates}
          accounts={accounts}
          records={publishRecords}
          loading={workspacePending}
          onNavigate={navigateTo}
          onLoadArticle={loadArticle}
        />
      )}
      {appRoute === 'style-learning' && <StyleLearningPage userId={currentUserId()} />}
      {appRoute === 'articles' && (
        <ArticleLibraryPage
          articles={articles}
          templates={templates}
          accounts={accounts}
          selectedTemplateId={selectedTemplateId}
          selectedAccountId={selectedAccountId}
          onRefresh={loadWorkspaceData}
          loading={workspacePending}
          onLoadArticle={loadArticle}
          onPublishArticle={publishArticle}
          onDeleteArticle={(article) => requestDelete({ kind: 'article', item: article })}
          onPreviewArticle={previewArticle}
          onNavigate={navigateTo}
          deletingId={deletingId}
        />
      )}
      {appRoute === 'article-preview' && (
        <ArticlePreviewPage
          article={previewingArticle}
          templates={templates}
          images={wechatImages}
          publishing={globalAction === 'preview-publish'}
          onBack={() => navigateTo('#/articles')}
          onEdit={loadArticle}
          onPublish={(article) => {
            setGlobalAction('preview-publish');
            void publishArticle(article, templates.find((template) => template.id === (article.styleTemplateId || article.templateId || selectedTemplateId)))
              .finally(() => setGlobalAction(''));
          }}
        />
      )}
      {appRoute === 'templates' && (
        <TemplateCenterPage
          templates={templates}
          loading={workspacePending}
          templateName={templateName}
          onTemplateNameChange={setTemplateName}
          onApplyTemplate={applySavedTemplate}
          onSetDefaultTemplate={(template) => void setDefaultTemplate(template)}
          onDeleteTemplate={(template) => requestDelete({ kind: 'template', item: template })}
          savingAction={globalAction}
          deletingId={deletingId}
        />
      )}
      {appRoute === 'materials' && (
        <MaterialsLibraryPage
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          materials={wechatImages}
          loading={workspacePending}
          deletingId={deletingId}
          onRefresh={() => void loadWechatImages()}
          onConfigureAccount={() => navigateTo('#/profile')}
          onProbeMaterial={(material) => void probeWechatImage(material)}
          onDeleteMaterial={(material) => requestDelete({ kind: 'wechatImage', item: material })}
        />
      )}
      {appRoute === 'accounts' && (
        <section className="profilePage">
          <section className="profileSection emptyProfileState">
            <h3><User size={18} />个人主页</h3>
            <p>公众号配置已迁移到个人主页，请从个人菜单进入后维护。</p>
            <button className="secondaryWide" type="button" onClick={() => navigateTo('#/profile')}><User size={16} />进入个人主页</button>
          </section>
        </section>
      )}
      {appRoute === 'publish-records' && <PublishRecordsPage records={publishRecords} loading={workspacePending} deletingId={deletingId} onDeleteRecord={(record) => requestDelete({ kind: 'publishRecord', item: record })} />}
      {appRoute === 'announcements' && <AnnouncementsPage />}
      {appRoute === 'guide' && <GuidePage onNavigate={navigateTo} />}
      {appRoute === 'profile' && user && (
        <ProfilePage
          user={user}
          loading={profilePending}
          profileSaving={profileSaving}
          message={profileMessage}
          profileForm={profileForm}
          templates={templates}
          accounts={accounts}
          templateName={templateName}
          accountForm={accountForm}
          selectedTemplateId={selectedTemplateId}
          onProfileFormChange={setProfileForm}
          onSaveProfile={() => void saveProfile()}
          onUploadAvatar={(file) => void uploadProfileAvatar(file)}
          onTemplateNameChange={setTemplateName}
          onSaveTemplate={() => void saveCurrentTemplate(false)}
          onSetDefaultTemplate={() => {
            const template = templates.find((item) => item.id === selectedTemplateId);
            if (template) void setDefaultTemplate(template);
            else void saveCurrentTemplate(true);
          }}
          onApplyTemplate={applySavedTemplate}
          onDeleteTemplate={(template) => requestDelete({ kind: 'template', item: template })}
          deletingId={deletingId}
          onAccountFormChange={setAccountForm}
          onSaveAccount={() => void saveAccount()}
          onUploadCover={(file) => void uploadAccountCover(file)}
          savingAction={globalAction}
        />
      )}
      {appRoute === 'profile' && !user && (
        <section className="profilePage">
          <section className="profileSection emptyProfileState">
            <h3><User size={18} />个人主页</h3>
            <p>登录后可以管理个人信息、密码、模板、公众号配置和暂存文章。</p>
            <button className="secondaryWide" type="button" onClick={() => openLoginPage()}><LogIn size={16} />登录工作台</button>
          </section>
        </section>
      )}
      {appRoute === 'login' && (
        <AuthPage
          form={loginForm}
          loading={loginLoading}
          mode="login"
          message={profileMessage}
          onChange={setLoginForm}
          onModeChange={openLoginPage}
          onSubmit={handleAuthSubmit}
        />
      )}
      {appRoute === 'register' && (
        <AuthPage
          form={loginForm}
          loading={loginLoading}
          mode="register"
          message={profileMessage}
          onChange={setLoginForm}
          onModeChange={openLoginPage}
          onSubmit={handleAuthSubmit}
        />
      )}
    </Suspense>
  );

  return (
    <main className={`appShell${sideNavCollapsed ? ' sideNavCollapsed' : ''}`}>
      <aside className="sideNav">
        <div className="brandBlock">
          <span className="wechatBrandIcon" aria-hidden="true">
            <svg viewBox="0 0 48 48" role="img" focusable="false">
              <path d="M20.5 13.5c-7.2 0-13 4.8-13 10.8 0 3.4 1.9 6.4 4.8 8.4l-1.1 4.1 4.8-2.4c1.4.4 2.9.7 4.5.7.8 0 1.6-.1 2.3-.2-.5-1.2-.8-2.4-.8-3.8 0-5.8 5.5-10.5 12.3-10.5.3 0 .7 0 1 .1-1.8-4.2-7.6-7.2-14.8-7.2Zm-4.9 7.1c-1 0-1.8-.7-1.8-1.6 0-.9.8-1.6 1.8-1.6s1.8.7 1.8 1.6c0 .9-.8 1.6-1.8 1.6Zm9.7 0c-1 0-1.8-.7-1.8-1.6 0-.9.8-1.6 1.8-1.6s1.8.7 1.8 1.6c0 .9-.8 1.6-1.8 1.6Z" />
              <path d="M34.2 23.2c-5.6 0-10.2 3.7-10.2 8.3s4.6 8.3 10.2 8.3c1.2 0 2.4-.2 3.5-.5l3.7 1.9-.9-3.2c2.4-1.5 3.9-3.8 3.9-6.5 0-4.6-4.6-8.3-10.2-8.3Zm-3.6 5.9c-.8 0-1.4-.5-1.4-1.2s.6-1.2 1.4-1.2 1.4.5 1.4 1.2-.6 1.2-1.4 1.2Zm7.2 0c-.8 0-1.4-.5-1.4-1.2s.6-1.2 1.4-1.2 1.4.5 1.4 1.2-.6 1.2-1.4 1.2Z" />
            </svg>
          </span>
          <div className="brandText"><strong>公众号助手</strong><small>公众号智能运营</small></div>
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
            {announcementsEnabledInUi && (
            <button
              className="announcementTopButton"
              type="button"
              aria-label="打开系统公告"
              title="系统公告"
              onClick={() => navigateTo('#/announcements')}
            >
              <Bell size={17} />
              {announcementUnreadCount > 0 && <span className="announcementBadge">{announcementUnreadCount > 9 ? '9+' : announcementUnreadCount}</span>}
            </button>
            )}
            {user ? (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button className="avatarButton" type="button" aria-label="打开个人菜单">
                    {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span>{profileInitial}</span>}
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="userDropdown" align="end" sideOffset={10}>
                    <strong>{user.displayName || user.email || user.username}</strong>
                    <DropdownMenu.Item asChild>
                      <button type="button" onClick={() => {
                      navigateTo('#/profile');
                    }}><User size={16} />个人主页</button>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <button type="button" onClick={logout}><LogOut size={16} />退出登录</button>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ) : (
              <button className="loginNavButton" onClick={() => openLoginPage()}><LogIn size={16} />登录</button>
            )}
          </div>
        </header>

        <section className="appContent">
          {pageContent}
        </section>
      </section>

      {editorActive && (
        <div
          ref={copySourceRef}
          className="richCopySource"
          aria-hidden="true"
          dangerouslySetInnerHTML={{
            __html: richArticleHtml,
          }}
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
      <ConfirmDialog
        open={!!deleteTarget}
        title={getDeleteDialogCopy(deleteTarget).title}
        description={getDeleteDialogCopy(deleteTarget).description}
        loading={!!deletingId}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDeleteTarget()}
      />
      {profileMessage && !saveThemeOpen && appRoute !== 'profile' && appRoute !== 'login' && appRoute !== 'register' && (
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
  return (
    <div className="pageLoading">
      <ContentSkeleton variant="dashboard" rows={1} />
    </div>
  );
}

function ContentSkeleton({ variant = 'list', rows = 4 }: { variant?: 'dashboard' | 'table' | 'cards' | 'list' | 'profile' | 'media'; rows?: number }) {
  if (variant === 'dashboard') {
    return (
      <div className="skeletonDashboard" aria-label="正在加载工作台">
        <div className="skeletonHero">
          <i className="skLine short" />
          <i className="skLine title" />
          <i className="skLine" />
        </div>
        <div className="skeletonMetricGrid">
          {Array.from({ length: 3 }, (_, index) => <i key={index} className="skCard" />)}
        </div>
        <div className="skeletonChart">
          {Array.from({ length: 12 }, (_, index) => <i key={index} style={{ height: `${34 + ((index * 13) % 48)}%` }} />)}
        </div>
      </div>
    );
  }
  if (variant === 'table') {
    return (
      <div className="skeletonTable" aria-label="正在加载表格">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="skTableRow">
            <i className="skLine wide" />
            <i className="skPill" />
            <i className="skLine" />
            <i className="skLine" />
            <i className="skLine short" />
            <i className="skButton" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === 'cards') {
    return <div className="skeletonCards" aria-label="正在加载卡片">{Array.from({ length: rows }, (_, index) => <i key={index} className="skCard" />)}</div>;
  }
  if (variant === 'profile') {
    return <div className="skeletonProfile" aria-label="正在加载个人资料">{Array.from({ length: rows }, (_, index) => <i key={index} />)}</div>;
  }
  if (variant === 'media') {
    return <div className="skeletonMediaList" aria-label="正在加载素材">{Array.from({ length: rows }, (_, index) => <i key={index} />)}</div>;
  }
  return <div className="skeletonList" aria-label="正在加载列表">{Array.from({ length: rows }, (_, index) => <i key={index} />)}</div>;
}

function DashboardPage({
  dashboard,
  articles,
  templates,
  accounts,
  records,
  loading,
  onNavigate,
  onLoadArticle,
}: {
  dashboard: DashboardStats | null;
  articles: SavedArticle[];
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  records: PublishRecord[];
  loading: boolean;
  onNavigate: (hash: string) => void;
  onLoadArticle: (article: SavedArticle) => void;
}) {
  const localArticleStats = useMemo(() => summarizeArticles(articles), [articles]);
  const articleCount = dashboard?.articleCount ?? localArticleStats.total;
  const draftCount = dashboard?.draftCount ?? localArticleStats.draft;
  const publishedCount = dashboard?.publishedCount ?? localArticleStats.published;
  const templateCount = dashboard?.templateCount ?? templates.length;
  const accountCount = dashboard?.accountCount ?? accounts.length;
  const successRecords = useMemo(() => records.reduce((count, record) => count + (record.status === 'SUCCESS' ? 1 : 0), 0), [records]);
  const readyScore = Math.min(99, Math.round(((publishedCount * 3) + draftCount + templateCount + accountCount) * 8));
  const metricCards = [
    { label: '文章资产', trend: '查看文章库', value: articleCount, icon: <Library size={18} />, color: '#1677ff', action: '#/articles' },
    { label: '待发布草稿', trend: '继续排版', value: draftCount, icon: <FileCode2 size={18} />, color: '#eb2f96', action: '#/editor' },
    { label: '推送记录', trend: '检查结果', value: publishedCount, icon: <Send size={18} />, color: '#52c41a', action: '#/publish-records' },
  ];
  const currencyCards = [
    { label: '模板库', value: templateCount, sub: '可复用排版方案', icon: <Palette size={16} />, color: 'gold', hash: '#/templates' },
    { label: '公众号', value: accountCount, sub: '已接入账号配置', icon: <Settings size={16} />, color: 'magenta', hash: '#/accounts' },
    { label: '成功推送', value: successRecords, sub: '草稿箱同步记录', icon: <CheckCircle2 size={16} />, color: 'green', hash: '#/publish-records' },
    { label: '近期文章', value: articles.slice(0, 7).length, sub: '最近更新内容', icon: <Clock3 size={16} />, color: 'cyan', hash: '#/articles' },
  ];
  const productionChartValues = articleCount === 0 ? [0, 0, 0, 0, 0, 0, 0] : [
    Math.max(1, Math.round(articleCount * .5)),
    Math.max(1, Math.round(articleCount * .65)),
    Math.max(1, Math.round(articleCount * .58)),
    Math.max(1, Math.round(articleCount * .78)),
    Math.max(1, Math.round(articleCount * .7)),
    Math.max(1, Math.round(articleCount * .9)),
    Math.max(1, articleCount),
  ];
  const latestArticle = articles[0];
  const primaryAccount = accounts[0];
  const chartLabels = ['May 23', 'May 24', 'May 25', 'May 26', 'May 27', 'May 28', 'May 29'];

  return (
    <section className="dashboardPage">
      <div className="dashboardComponentShell">
        <Row gutter={[20, 20]} align="stretch">
          <Col xs={24} xl={17}>
            <Space direction="vertical" size={20} className="dashboardComponentStack">
              <Card className="dashboardAntHero" bordered={false}>
                <Row gutter={[16, 16]} align="middle" justify="space-between">
                  <Col>
                    <Typography.Text type="secondary">今日最短路径</Typography.Text>
                    <Typography.Title level={2}>公众号运营资产总览</Typography.Title>
                    <Typography.Paragraph>从内容编辑、主题排版，到推送公众号草稿箱。</Typography.Paragraph>
                  </Col>
                  <Col>
                    <Button type="primary" size="large" icon={<Plus size={16} />} onClick={() => onNavigate('#/editor')}>新建文章</Button>
                  </Col>
                </Row>
              </Card>

              <Row gutter={[16, 16]}>
                {metricCards.map((card) => (
                  <Col key={card.label} xs={24} md={8}>
                    <Card className="dashboardMetricComponent" hoverable onClick={() => onNavigate(card.action)}>
                      <Space direction="vertical" size={12}>
                        <Tag color={card.color} icon={card.icon}>{card.trend}</Tag>
                        <Statistic title={card.label} value={card.value} valueStyle={{ color: '#1f2937' }} />
                      </Space>
                    </Card>
                  </Col>
                ))}
              </Row>

              <Card
                className="dashboardChartComponent"
                title={<Space direction="vertical" size={0}><Typography.Text type="secondary">内容生产情况</Typography.Text><Typography.Title level={3}>{articleCount.toLocaleString('zh-CN')} 篇内容资产</Typography.Title></Space>}
                extra={<Button onClick={() => onNavigate('#/articles')}>打开文章库</Button>}
              >
                {loading && !articleCount ? <Skeleton active paragraph={{ rows: 6 }} /> : <ProductionChart labels={chartLabels} values={productionChartValues} currentValue={articleCount} />}
              </Card>
            </Space>
          </Col>

          <Col xs={24} xl={7}>
            <Space direction="vertical" size={20} className="dashboardComponentStack">
              <Card className="dashboardAntHero dashboardAntHeroSide" bordered={false}>
                <Typography.Text type="secondary">发布配置</Typography.Text>
                <Typography.Title level={2}>账号与发布状态</Typography.Title>
                <Typography.Paragraph>{accountCount > 0 ? '公众号账号已配置，可继续推送草稿。' : '先配置公众号账号，发布链路才完整。'}</Typography.Paragraph>
                <Button type="primary" icon={<Plus size={16} />} onClick={() => onNavigate('#/accounts')}>配置账号</Button>
              </Card>

              <Card className="dashboardReadinessComponent">
                <Row align="middle" justify="space-between">
                  <Col>
                    <Statistic title="就绪度" value={readyScore} suffix="%" />
                  </Col>
                  <Col>
                    <Progress type="circle" percent={readyScore} size={78} strokeColor="#49c5a8" />
                  </Col>
                </Row>
                <Typography.Title level={4}>{primaryAccount?.name || '还没有公众号配置'}</Typography.Title>
                <Typography.Paragraph>{primaryAccount?.appId || '配置 AppID/AppSecret 后即可自动推送草稿箱'}</Typography.Paragraph>
                <Typography.Text type="secondary">{new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })}</Typography.Text>
              </Card>

              <Row gutter={[12, 12]}>
                {currencyCards.map((card) => (
                  <Col key={card.label} xs={12}>
                    <Card className="dashboardMiniComponent" hoverable onClick={() => onNavigate(card.hash)}>
                      <Tag color={card.color} icon={card.icon}>{card.label}</Tag>
                      <Statistic value={card.value} />
                      <Typography.Text type="secondary">{card.sub}</Typography.Text>
                    </Card>
                  </Col>
                ))}
              </Row>

              <Card className="dashboardRecentComponent" title="最近文章" extra={<Button type="link" onClick={() => onNavigate('#/articles')}>查看全部</Button>}>
                <AntList
                  dataSource={articles.slice(0, 4)}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无暂存文章" /> }}
                  renderItem={(article) => (
                    <AntList.Item onClick={() => onLoadArticle(article)} className="dashboardRecentItem">
                      <AntList.Item.Meta
                        title={article.title || '未命名文章'}
                        description={<Space size={6}><Tag>{articleStatusText(article.status)}</Tag><Typography.Text type="secondary">{formatDate(article.updatedAt)}</Typography.Text></Space>}
                      />
                    </AntList.Item>
                  )}
                />
              </Card>
            </Space>
          </Col>
        </Row>
      </div>
    </section>
  );
}

function ProductionChart({ labels, values, currentValue }: { labels: string[]; values: number[]; currentValue: number }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const previousValues = useMemo(() => values.map((value, index) => Math.max(0, Math.round(value * (index % 2 === 0 ? .82 : .74)))), [values]);

  useEffect(() => {
    if (!chartRef.current) return undefined;
    const chart = echarts.init(chartRef.current);
    const option: EChartsOption = {
      color: ['#1677ff', '#49c5a8'],
      tooltip: { trigger: 'axis' },
      grid: { top: 28, right: 18, bottom: 34, left: 34, containLabel: true },
      xAxis: { type: 'category', boundaryGap: false, data: labels, axisTick: { show: false }, axisLine: { lineStyle: { color: '#d8e2ef' } } },
      yAxis: { type: 'value', min: 0, minInterval: 1, splitLine: { lineStyle: { color: '#edf2f8' } }, axisLabel: { color: '#8492a6' } },
      series: [
        { name: '本周', type: 'line', smooth: true, data: values, symbolSize: 8, lineStyle: { width: 4 }, areaStyle: { opacity: .16 } },
        { name: '上周', type: 'line', smooth: true, data: previousValues, symbolSize: 6, lineStyle: { width: 3, type: 'dashed' } },
      ],
    };
    chart.setOption(option);
    const resize = () => chart.resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      chart.dispose();
    };
  }, [currentValue, labels, previousValues, values]);

  return <div ref={chartRef} className="dashboardEchart" role="img" aria-label="最近 7 天内容生产趋势" />;
}

function GuidePage({ onNavigate }: { onNavigate: (hash: string) => void }) {
  const skillDownloadUrl = assetUrl('/downloads/wechat-publishing-skills.zip');
  const guideSteps = [
    {
      title: '先配置主题模板',
      body: '没有配置公众号账号时，仍然可以进入排版编辑和模板中心，调整标题、正文、引用、代码块、图片边框等主题样式，并保存为自己的常用模板。',
      note: '主题能力不依赖微信 AppID，适合先把文章视觉风格定下来。',
      action: '打开模板中心',
      hash: '#/templates',
      icon: <Palette size={20} />,
    },
    {
      title: '配置公众号 AppID / AppSecret',
      body: '进入个人主页维护公众号配置。配置后，工具才能调用微信能力处理图片素材、封面图和草稿箱发布。',
      note: '不配置也能编辑主题和文章，但文章图片存储、封面上传、草稿发布会受限。',
      action: '去配置账号',
      hash: '#/profile',
      icon: <Settings size={20} />,
    },
    {
      title: '编写或导入 Markdown 文章',
      body: '在排版编辑页写文章、套用主题、预览公众号效果，也可以从文章库继续编辑之前保存的内容。',
      note: '建议先确认标题、摘要、正文结构，再进入配图和发布确认。',
      action: '开始编辑',
      hash: '#/editor',
      icon: <FileCode2 size={20} />,
    },
    {
      title: '文章图片统一走微信存储',
      body: '公众号图文里的正文图片和封面图，都需要进入微信素材体系。配置公众号后，上传图片会生成可用于公众号草稿的微信素材地址或 media_id。',
      note: '这是微信发布链路的限制，不是单纯把本地图片地址写进文章就能稳定展示。',
      action: '查看文章库',
      hash: '#/articles',
      icon: <Image size={20} />,
    },
    {
      title: '通过 Agent 生成与优化内容',
      body: '可以让 Agent 帮你写选题、生成正文、优化标题摘要、补充配图建议，并按当前主题整理成适合公众号发布的内容。',
      note: 'Agent 更适合处理完整流程：主题选择、文章改写、配图整理、确认后推送草稿。',
      action: '查看工作台',
      hash: '#/',
      icon: <Monitor size={20} />,
    },
    {
      title: '确认后发布到草稿箱',
      body: '发布前检查预览、账号、主题和封面。确认无误后，系统会把文章推送到微信公众号草稿箱，后续在微信公众平台做最终发布。',
      note: '发布记录会保留成功、失败和错误信息，方便排查 AppSecret、素材或草稿接口问题。',
      action: '查看发布记录',
      hash: '#/publish-records',
      icon: <Send size={20} />,
    },
  ];

  return (
    <section className="guidePage">
      <header className="guideHero">
        <span>使用说明</span>
        <h2>从主题配置到微信公众号草稿箱</h2>
        <p>这个工具可以先做公众号文章排版和主题管理；配置公众号后，再接入微信素材存储、封面上传、草稿发布和 Agent 自动化内容流程。</p>
      </header>

      <section className="guideFlow" aria-label="发布链路">
        <div><FileCode2 size={18} /><span>本地编辑</span></div>
        <i aria-hidden="true" />
        <div><Image size={18} /><span>微信素材</span></div>
        <i aria-hidden="true" />
        <div><Palette size={18} /><span>套用主题</span></div>
        <i aria-hidden="true" />
        <div><Send size={18} /><span>草稿箱</span></div>
      </section>

      <section className="guideNotice">
        <strong><CheckCircle2 size={18} />可先用起来</strong>
        <p>如果暂时没有公众号配置，可以先编辑文章、调主题、保存模板。只要涉及文章图片存储、封面图、草稿发布，就需要先配置微信公众号账号。</p>
      </section>

      <section className="guideSkillCard" aria-label="自动发布 skill 下载">
        <div className="guideSkillIcon" aria-hidden="true">微</div>
        <div className="guideSkillMain">
          <div className="guideSkillHeader">
            <div>
              <h3>公众号自动发布 skill</h3>
              <div className="guideSkillMeta">
                <span>v1.0.0</span>
                <strong>已发布</strong>
                <em>Codex / 微信公众号</em>
              </div>
            </div>
            <Star size={18} aria-hidden="true" />
          </div>
          <p>内置平台发布版和本地直连版两套 skill。平台已配置 AppID 时只填 userId；没有平台配置时，在本地 .env 填写 AppID / AppSecret 后调用微信官方接口创建草稿。</p>
          <div className="guideSkillFooter">
            <span><Clock3 size={14} />2026-05-29</span>
            <span><Download size={14} />ZIP 安装包</span>
            <a className="guideSkillDownload" href={skillDownloadUrl} download>
              <Download size={16} />
              下载 skill
            </a>
          </div>
        </div>
      </section>

      <div className="guideSteps">
        {guideSteps.map((step, index) => (
          <article className="guideStep" key={step.title}>
            <div className="guideStepIndex">{index + 1}</div>
            <div className="guideStepIcon" aria-hidden="true">{step.icon}</div>
            <div className="guideStepBody">
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              <small>{step.note}</small>
            </div>
            <button type="button" onClick={() => onNavigate(step.hash)}>{step.action}</button>
          </article>
        ))}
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
  loading,
  onLoadArticle,
  onPublishArticle,
  onDeleteArticle,
  onPreviewArticle,
  onNavigate,
  deletingId,
}: {
  articles: SavedArticle[];
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  selectedTemplateId: string;
  selectedAccountId: string;
  onRefresh: () => void;
  loading: boolean;
  onLoadArticle: (article: SavedArticle) => void;
  onPublishArticle: (article: SavedArticle, template?: ArticleTemplate) => Promise<PublishDraftResult>;
  onDeleteArticle: (article: SavedArticle) => void;
  onPreviewArticle: (article: SavedArticle) => void;
  onNavigate: (hash: string) => void;
  deletingId: string;
}) {
  const [keyword, setKeyword] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [templateFilter, setTemplateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [publishingArticleId, setPublishingArticleId] = useState('');
  const [publishMessage, setPublishMessage] = useState('');
  const deferredKeyword = useDeferredValue(keyword);
  const pageSize = 10;
  const tabItems = [
    { key: 'all', label: '全部文章', count: articles.length },
    { key: 'draft', label: '草稿箱', count: articles.filter((article) => article.status?.toUpperCase() === 'DRAFT').length },
    { key: 'published', label: '已发布', count: articles.filter((article) => article.status?.toUpperCase() === 'PUBLISHED').length },
    { key: 'template', label: '模板归档', count: templates.length },
    { key: 'record', label: '发布记录', count: articles.filter((article) => article.status?.toUpperCase() === 'SUCCESS').length },
  ];
  const filtered = useMemo(() => {
    const query = deferredKeyword.trim().toLowerCase();
    return articles.filter((article) => {
      const normalizedStatus = article.status?.toUpperCase() || 'DRAFT';
      const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
      if (activeTab === 'draft' && normalizedStatus !== 'DRAFT') return false;
      if (activeTab === 'published' && normalizedStatus !== 'PUBLISHED') return false;
      if (activeTab === 'record' && normalizedStatus !== 'SUCCESS') return false;
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (templateFilter !== 'all' && templateId !== templateFilter) return false;
      if (!query) return true;
      return `${article.title}${article.digest}${article.author}`.toLowerCase().includes(query);
    });
  }, [activeTab, articles, deferredKeyword, selectedTemplateId, statusFilter, templateFilter]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, index) => index + 1);

  async function handlePublishArticle(article: SavedArticle) {
    setPublishingArticleId(article.id);
    setPublishMessage('');
    try {
      const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
      const result = await onPublishArticle(article, templates.find((template) => template.id === templateId));
      setPublishMessage(buildPublishMessage(result, article.title));
    } catch (error) {
      setPublishMessage(getApiErrorMessage(error, '推送失败'));
    } finally {
      setPublishingArticleId('');
    }
  }

  function resetFilters() {
    setKeyword('');
    setStatusFilter('all');
    setTemplateFilter('all');
    setPage(1);
  }

  return (
    <section className="managementPage articleLibraryPage">
      <div className="articleLibraryTabs" role="tablist" aria-label="文章库视图">
        {tabItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={activeTab === item.key ? 'active' : ''}
            onClick={() => {
              setActiveTab(item.key);
              setPage(1);
            }}
          >
            {item.label}
            <small>{item.count}</small>
          </button>
        ))}
      </div>
      <div className="articleLibraryToolbar">
        <select value={statusFilter} onChange={(event) => {
          setStatusFilter(event.target.value);
          setPage(1);
        }} aria-label="按状态筛选">
          <option value="all">全部状态</option>
          <option value="DRAFT">草稿</option>
          <option value="PUBLISHED">已发布</option>
          <option value="SUCCESS">成功</option>
          <option value="FAILED">失败</option>
        </select>
        <select value={templateFilter} onChange={(event) => {
          setTemplateFilter(event.target.value);
          setPage(1);
        }} aria-label="按模板筛选">
          <option value="all">全部模板</option>
          {templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
        </select>
        <label className="articleLibrarySearch">
          <Search size={18} />
          <input value={keyword} onChange={(event) => {
            setKeyword(event.target.value);
            setPage(1);
          }} placeholder="搜索文章标题、摘要、作者" />
        </label>
        <button className="articleLibraryDate" type="button"><Clock3 size={16} />更新时间</button>
        <button type="button" onClick={resetFilters}>重置</button>
        <button className="articleLibraryPrimary" type="button" onClick={() => onNavigate('#/editor')}>
          <Plus size={18} />新建文章
        </button>
      </div>
      {publishMessage && <div className="inlineNotice">{publishMessage}</div>}
      <div className="articleLibraryTable">
        <div className="articleLibraryHead">
          <span><input type="checkbox" aria-label="选择全部文章" /></span>
          <span>文章信息</span>
          <span>状态</span>
          <span>模板</span>
          <span>公众号</span>
          <span>更新时间</span>
          <span>操作</span>
        </div>
        {loading && articles.length === 0 ? <ContentSkeleton variant="table" rows={7} /> : pageRows.map((article) => {
          const templateId = article.styleTemplateId || article.templateId || selectedTemplateId;
          const accountId = article.accountId || selectedAccountId;
          return (
            <article key={article.id} className="articleLibraryRow">
              <span><input type="checkbox" aria-label={`选择${article.title || '文章'}`} /></span>
              <div className="articleTitleCell">
                {coverPreviewSrc(article.cover) ? (
                  <img src={coverPreviewSrc(article.cover)} alt={`${article.title || '文章'}封面`} />
                ) : (
                  <span className="coverPreviewPlaceholder"><Image size={18} />未上传封面</span>
                )}
                <div>
                  <strong>{article.title || '未命名文章'}</strong>
                  <small>{article.digest || article.author || '暂无摘要'}</small>
                </div>
              </div>
              <span><StatusPill status={article.status} /></span>
              <span>{findName(templates, templateId, '未选择')}</span>
              <span>{findName(accounts, accountId, '未配置')}</span>
              <span>{formatTableDate(article.updatedAt)}</span>
              <div className="rowActions">
                <button onClick={() => onPreviewArticle(article)}>预览</button>
                <button onClick={() => onLoadArticle(article)}>编辑</button>
                <button disabled={publishingArticleId === article.id} onClick={() => void handlePublishArticle(article)}>
                  {publishingArticleId === article.id ? '推送中' : '推送草稿'}
                </button>
                <button className="dangerButton" disabled={deletingId === article.id} onClick={() => onDeleteArticle(article)}>{deletingId === article.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}{deletingId === article.id ? '删除中' : '删除'}</button>
              </div>
            </article>
          );
        })}
        {!loading && filtered.length === 0 && <p className="emptyState">{keyword.trim() ? '没有匹配的文章。' : '暂无文章，先打开编辑器暂存一篇内容。'}</p>}
        <div className="articleLibraryPagination">
          <span>共 {filtered.length} 条</span>
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>‹</button>
          {pageNumbers.map((number) => (
            <button key={number} type="button" className={currentPage === number ? 'active' : ''} onClick={() => setPage(number)}>{number}</button>
          ))}
          {totalPages > 6 && <span>...</span>}
          {totalPages > 5 && <button type="button" className={currentPage === totalPages ? 'active' : ''} onClick={() => setPage(totalPages)}>{totalPages}</button>}
          <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>›</button>
          <select value={pageSize} aria-label="每页条数" disabled>
            <option value={10}>10 条/页</option>
          </select>
        </div>
      </div>
    </section>
  );
}

function ArticleMetaBar({
  meta,
  cover,
  collapsed,
  height,
  resizing,
  uploading,
  saving,
  hasConfiguredWechatAccount,
  onMetaChange,
  onUploadCover,
  onConfigureAccount,
  onSave,
  onToggleCollapse,
  onResizeStart,
}: {
  meta: { title: string; digest: string; author: string; cover: string };
  cover: ReturnType<typeof resolveCoverPreview>;
  collapsed: boolean;
  height: number;
  resizing: boolean;
  uploading: boolean;
  saving: boolean;
  hasConfiguredWechatAccount: boolean;
  onMetaChange: (meta: { title: string; digest: string; author: string; cover: string }) => void;
  onUploadCover: (file: File) => void;
  onConfigureAccount: () => void;
  onSave: () => void;
  onToggleCollapse: () => void;
  onResizeStart: (startY: number) => void;
}) {
  return (
    <section
      className={`articleMetaBar${collapsed ? ' collapsed' : ''}${resizing ? ' resizing' : ''}`}
      style={collapsed ? undefined : { '--article-meta-height': `${height}px` } as React.CSSProperties}
    >
      <div className="articleMetaSummary">
        <div>
          <strong>{meta.title.trim() || '未命名文章'}</strong>
          <span>{collapsed ? (meta.digest.trim() || '文章信息已收起') : '封面、标题和摘要'}</span>
        </div>
        <button
          className="articleMetaToggleButton"
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          title={collapsed ? '展开文章信息' : '收起文章信息'}
        >
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          <span>{collapsed ? '展开' : '收起'}</span>
        </button>
      </div>
      {!collapsed && (
        <div className="articleMetaContent">
          <figure>
            {cover.src ? (
              <img src={cover.src} alt="文章封面" />
            ) : (
              <span className="coverPreviewPlaceholder"><Image size={18} />{cover.label}</span>
            )}
            <figcaption>{cover.caption}</figcaption>
          </figure>
          <div className="articleMetaFields">
            <label>
              <span>标题</span>
              <input value={meta.title} onChange={(event) => onMetaChange({ ...meta, title: event.target.value })} placeholder="请输入文章标题" />
            </label>
            <label>
              <span>摘要</span>
              <input value={meta.digest} onChange={(event) => onMetaChange({ ...meta, digest: event.target.value })} placeholder="用于公众号摘要，可选" />
            </label>
          </div>
          <div className="articleMetaActions">
            {hasConfiguredWechatAccount ? (
              <label className={`uploadButton${uploading ? ' disabled' : ''}`}>
                {uploading ? <Loader2 className="spin" size={16} /> : <Image size={16} />}上传封面
                <input type="file" accept="image/*" disabled={uploading} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onUploadCover(file);
                  event.currentTarget.value = '';
                }} />
              </label>
            ) : (
              <button type="button" className="secondaryWide" onClick={onConfigureAccount}>
                <Settings size={16} />配置公众号
              </button>
            )}
            <button type="button" onClick={onSave} disabled={saving}>
              {saving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}{saving ? '保存中' : '保存文章'}
            </button>
            {!hasConfiguredWechatAccount && <p className="articleMetaHint">请先配置微信公众号，配置后才能上传封面。</p>}
          </div>
        </div>
      )}
      {!collapsed && (
        <button
          className="articleMetaResizeHandle"
          type="button"
          aria-label="拖动调整文章信息高度"
          title="拖动调整文章信息高度"
          onMouseDown={(event) => onResizeStart(event.clientY)}
        />
      )}
    </section>
  );
}

function ArticlePreviewPage({
  article,
  templates,
  images,
  publishing,
  onBack,
  onEdit,
  onPublish,
}: {
  article: SavedArticle | null;
  templates: ArticleTemplate[];
  images: WechatImageMaterial[];
  publishing: boolean;
  onBack: () => void;
  onEdit: (article: SavedArticle) => void;
  onPublish: (article: SavedArticle) => void;
}) {
  const template = article ? templates.find((item) => item.id === (article.styleTemplateId || article.templateId)) : undefined;
  const contentHtml = article ? replaceWechatImageUrlsForPreview(renderArticleWithTemplate(article.markdown, template), images) : '';
  return (
    <section className="articlePreviewPage">
      <header className="articlePreviewToolbar">
        <button type="button" onClick={onBack}>返回文章库</button>
        {article && (
          <div>
            <button type="button" onClick={() => onEdit(article)}><Type size={16} />编辑</button>
            <button type="button" onClick={() => onPublish(article)} disabled={publishing}>
              {publishing ? <Loader2 className="spin" size={16} /> : <Send size={16} />}{publishing ? '推送中' : '推送草稿'}
            </button>
          </div>
        )}
      </header>
      {!article ? (
        <p className="emptyState">没有找到这篇文章，可能尚未同步文章库。</p>
      ) : (
        <main className="articlePreviewStage">
          <article className="wechatReaderPage">
            {coverPreviewSrc(article.cover, images) ? (
              <img className="wechatReaderCover" src={coverPreviewSrc(article.cover, images)} alt="文章封面" />
            ) : (
              <span className="coverPreviewPlaceholder wechatReaderCoverPlaceholder"><Image size={18} />未上传封面</span>
            )}
            <h1>{article.title}</h1>
            <div className="wechatReaderMeta">
              <span>{article.author || '公众号作者'}</span>
              <span>{formatDate(article.updatedAt)}</span>
            </div>
            {article.digest && <p className="wechatReaderDigest">{article.digest}</p>}
            <div className="wechatReaderBody" dangerouslySetInnerHTML={{ __html: contentHtml }} />
          </article>
        </main>
      )}
    </section>
  );
}

function TemplateCenterPage({
  templates,
  loading,
  templateName,
  onTemplateNameChange,
  onApplyTemplate,
  onSetDefaultTemplate,
  onDeleteTemplate,
  savingAction,
  deletingId,
}: {
  templates: ArticleTemplate[];
  loading: boolean;
  templateName: string;
  onTemplateNameChange: (name: string) => void;
  onApplyTemplate: (template: ArticleTemplate) => void;
  onSetDefaultTemplate: (template: ArticleTemplate) => void;
  onDeleteTemplate: (template: ArticleTemplate) => void;
  savingAction: string;
  deletingId: string;
}) {
  return (
    <section className="managementPage">
      <div className="toolbarPanel">
        <input value={templateName} onChange={(event) => onTemplateNameChange(event.target.value)} placeholder="模板名称" />
      </div>
      <div className="templateCards">
        {loading && templates.length === 0 ? <ContentSkeleton variant="cards" rows={6} /> : templates.map((template) => {
          const summary = getTemplateSummary(template);
          const settingDefault = savingAction === `defaultTemplate:${template.id}`;
          return (
            <article key={template.id}>
              <div>
                <h3>{template.name}</h3>
                <span>{template.defaultTemplate ? '默认模板' : '普通模板'} · {formatDate(template.updatedAt)}</span>
              </div>
              {template.description && <p>{template.description}</p>}
              <div className="templateSummary">
                <div className="templateColorStrip">
                  <i style={{ background: summary.primaryColor }} />
                  <i style={{ background: summary.softColor }} />
                  <div>
                    <b>{summary.themeName}</b>
                    <span>{summary.backgroundLabel} · {summary.codeHighlight ? '代码高亮' : '纯色代码'}</span>
                  </div>
                </div>
                <div className="templateStats">
                  {summary.stats.map((item) => (
                    <span key={item.label}><b>{item.value}</b>{item.label}</span>
                  ))}
                </div>
                <div className="templateStyleList">
                  {summary.styles.map((item) => (
                    <span key={item.label}>{item.label}<b>{item.value}</b></span>
                  ))}
                </div>
              </div>
              <div className="cardActions">
                <button onClick={() => onApplyTemplate(template)}>应用到编辑器</button>
                <button onClick={() => onSetDefaultTemplate(template)} disabled={template.defaultTemplate || settingDefault}>
                  {settingDefault ? <Loader2 className="spin" size={15} /> : <CheckCircle2 size={15} />}
                  {template.defaultTemplate ? '默认' : '设为默认'}
                </button>
                <button className="dangerButton" onClick={() => onDeleteTemplate(template)} disabled={template.defaultTemplate || deletingId === template.id}>{deletingId === template.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}{deletingId === template.id ? '删除中' : '删除'}</button>
              </div>
            </article>
          );
        })}
        {!loading && templates.length === 0 && <p className="emptyState">暂无模板，先到排版编辑里保存当前参数。</p>}
      </div>
    </section>
  );
}

function AccountSettingsPage({
  selectedAccountId,
  accountForm,
  materials,
  loading,
  onAccountFormChange,
  onSaveAccount,
  onUploadCover,
  onUploadWechatImage,
  onProbeWechatImage,
  onDeleteWechatImage,
  onConfigureAccount,
  savingAction,
  imageAction,
  deletingId,
}: {
  selectedAccountId: string;
  accountForm: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string };
  materials: WechatImageMaterial[];
  loading: boolean;
  onAccountFormChange: (form: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string }) => void;
  onSaveAccount: () => void;
  onUploadCover: (file: File) => void;
  onUploadWechatImage: (file: File, usageType: 'content' | 'cover') => void;
  onProbeWechatImage: (material: WechatImageMaterial) => void;
  onDeleteWechatImage: (material: WechatImageMaterial) => void;
  onConfigureAccount: () => void;
  savingAction: string;
  imageAction: string;
  deletingId: string;
}) {
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const toggleSecret = (key: string) => setVisibleSecrets((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <section className="accountPage">
      <section className="accountFormPanel">
        <label className="stackField">公众号名称<input value={accountForm.name} onChange={(event) => onAccountFormChange({ ...accountForm, name: event.target.value })} /></label>
        <SensitiveInput
          label="AppID"
          value={accountForm.appId}
          placeholder="公众号 AppID"
          visible={!!visibleSecrets.accountAppId}
          onToggle={() => toggleSecret('accountAppId')}
          onChange={(value) => onAccountFormChange({ ...accountForm, appId: value })}
        />
        <SensitiveInput
          label="AppSecret"
          value={accountForm.appSecret}
          placeholder={accountForm.id ? '留空则保持原密钥' : '公众号 AppSecret'}
          visible={!!visibleSecrets.accountAppSecret}
          onToggle={() => toggleSecret('accountAppSecret')}
          onChange={(value) => onAccountFormChange({ ...accountForm, appSecret: value })}
        />
        <label className="stackField">默认作者<input value={accountForm.author} onChange={(event) => onAccountFormChange({ ...accountForm, author: event.target.value })} /></label>
        <figure className="coverPreview accountCoverPreview">
          {coverPreviewSrc(accountForm.defaultThumbMediaId) ? (
            <img src={coverPreviewSrc(accountForm.defaultThumbMediaId)} alt="默认封面" />
          ) : (
            <span className="coverPreviewPlaceholder"><Image size={18} />未上传封面</span>
          )}
          <figcaption>{accountForm.defaultThumbMediaId ? '当前封面素材已配置' : '请上传公众号素材库封面'}</figcaption>
        </figure>
        <label className="stackField">上传默认封面到公众号素材库<input type="file" accept="image/*" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUploadCover(file);
          event.currentTarget.value = '';
        }} /></label>
        <label className="stackField">封面素材 media_id<input placeholder="上传封面后自动写入，或粘贴公众号素材 media_id" value={accountForm.defaultThumbMediaId} onChange={(event) => onAccountFormChange({ ...accountForm, defaultThumbMediaId: event.target.value })} /></label>
        <div className="formActions">
          <button className="primaryWide" onClick={onSaveAccount} disabled={savingAction === 'account'}>{savingAction === 'account' ? <Loader2 className="spin" size={17} /> : <Save size={17} />}保存公众号配置</button>
        </div>
        <section className="wechatImagePanel">
          <div className="sectionTitle">
            <h2>微信图片素材</h2>
            <span>{materials.length} 张</span>
          </div>
          {selectedAccountId ? (
            <div className="imageUploadActions">
              <label>
                {imageAction === 'content' ? <Loader2 className="spin" size={16} /> : <Image size={16} />}上传正文图
                <input type="file" accept="image/*" disabled={!!imageAction} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onUploadWechatImage(file, 'content');
                  event.currentTarget.value = '';
                }} />
              </label>
              <label>
                {imageAction === 'cover' ? <Loader2 className="spin" size={16} /> : <Image size={16} />}上传封面图
                <input type="file" accept="image/*" disabled={!!imageAction} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onUploadWechatImage(file, 'cover');
                  event.currentTarget.value = '';
                }} />
              </label>
            </div>
          ) : (
            <button type="button" className="secondaryWide" onClick={onConfigureAccount}>
              <Settings size={16} />先配置微信公众号
            </button>
          )}
          <div className="wechatImageGrid">
            {loading && materials.length === 0 ? <ContentSkeleton variant="media" rows={4} /> : materials.map((material) => (
              <WechatImageCard
                key={material.id}
                material={material}
                deleting={deletingId === material.id}
                onProbe={() => onProbeWechatImage(material)}
                onDelete={() => onDeleteWechatImage(material)}
              />
            ))}
            {!loading && materials.length === 0 && <p className="emptyState">还没有微信图片素材。正文图会保存微信 URL，封面图会保存 media_id。</p>}
          </div>
        </section>
      </section>
    </section>
  );
}

function PublishRecordsPage({ records, loading, deletingId, onDeleteRecord }: { records: PublishRecord[]; loading: boolean; deletingId: string; onDeleteRecord: (record: PublishRecord) => void }) {
  return (
    <section className="managementPage">
      <div className="dataTable recordTable">
        <div className="tableHead"><span>文章</span><span>状态</span><span>草稿 media_id</span><span>消息</span><span>时间</span><span>操作</span></div>
        {loading && records.length === 0 ? <ContentSkeleton variant="table" rows={6} /> : records.map((record) => (
          <article key={record.id}>
            <div><strong>{record.title}</strong><small>{record.articleId}</small></div>
            <span><StatusPill status={record.status} /></span>
            <span>{record.draftMediaId || '-'}</span>
            <span>{record.message || '-'}</span>
            <span>{formatDate(record.createdAt)}</span>
            <div className="rowActions"><button className="dangerButton" disabled={deletingId === record.id} onClick={() => onDeleteRecord(record)}>{deletingId === record.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}{deletingId === record.id ? '删除中' : '删除'}</button></div>
          </article>
        ))}
        {!loading && records.length === 0 && <p className="emptyState">暂无发布记录。</p>}
      </div>
    </section>
  );
}

function MaterialsLibraryPage({
  accounts,
  selectedAccountId,
  materials,
  loading,
  deletingId,
  onRefresh,
  onConfigureAccount,
  onProbeMaterial,
  onDeleteMaterial,
}: {
  accounts: WechatAccountConfig[];
  selectedAccountId: string;
  materials: WechatImageMaterial[];
  loading: boolean;
  deletingId: string;
  onRefresh: () => void;
  onConfigureAccount: () => void;
  onProbeMaterial: (material: WechatImageMaterial) => void;
  onDeleteMaterial: (material: WechatImageMaterial) => void;
}) {
  const [usageFilter, setUsageFilter] = useState<'all' | 'content' | 'cover'>('all');
  const [keyword, setKeyword] = useState('');
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId);
  const normalizedKeyword = keyword.trim().toLowerCase();
  const contentCount = materials.filter((item) => item.usageType === 'content').length;
  const coverCount = materials.filter((item) => item.usageType === 'cover').length;
  const filteredMaterials = materials.filter((material) => {
    if (usageFilter !== 'all' && material.usageType !== usageFilter) return false;
    if (!normalizedKeyword) return true;
    return [
      material.originalName,
      material.mediaId,
      material.wechatUrl,
      material.previewUrl,
      material.sha256,
      material.probeMessage,
    ].some((value) => value.toLowerCase().includes(normalizedKeyword));
  });
  const filterOptions: Array<{ key: 'all' | 'content' | 'cover'; label: string; count: number }> = [
    { key: 'all', label: '全部', count: materials.length },
    { key: 'content', label: '正文图', count: contentCount },
    { key: 'cover', label: '封面图', count: coverCount },
  ];

  return (
    <section className="materialsPage">
      <header className="materialsHeader">
        <div>
          <span className="sectionEyebrow">微信图片素材</span>
          <h2>素材库</h2>
          <p>{selectedAccount ? `当前公众号：${selectedAccount.name}` : '请先配置公众号，再查看已上传的微信图片素材。'}</p>
        </div>
        <div className="materialsHeaderActions">
          <button className="secondaryButton" type="button" onClick={onRefresh} disabled={!selectedAccountId || loading}>
            {loading ? <Loader2 className="spin" size={16} /> : <RefreshCw size={16} />}刷新
          </button>
          {!selectedAccountId && (
            <button className="primaryAction" type="button" onClick={onConfigureAccount}>
              <Settings size={16} />配置公众号
            </button>
          )}
        </div>
      </header>

      <div className="materialsStats">
        <div><strong>{materials.length}</strong><span>全部素材</span></div>
        <div><strong>{contentCount}</strong><span>正文图片</span></div>
        <div><strong>{coverCount}</strong><span>封面图片</span></div>
      </div>

      <div className="materialsControls">
        <div className="materialsSegmented" role="tablist" aria-label="素材用途筛选">
          {filterOptions.map((option) => (
            <button key={option.key} type="button" className={usageFilter === option.key ? 'active' : ''} onClick={() => setUsageFilter(option.key)}>
              {option.label}<span>{option.count}</span>
            </button>
          ))}
        </div>
        <label className="materialsSearch">
          <Search size={16} />
          <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索文件名、media_id、URL 或哈希" />
        </label>
      </div>

      {!selectedAccountId ? (
        <div className="materialsEmpty">
          <Settings size={24} />
          <strong>还没有可用公众号</strong>
          <p>素材按公众号账号归档，先完成公众号配置后即可查看上传记录。</p>
          <button className="secondaryWide" type="button" onClick={onConfigureAccount}>去配置</button>
        </div>
      ) : loading && materials.length === 0 ? (
        <div className="materialsGrid"><ContentSkeleton variant="media" rows={6} /></div>
      ) : filteredMaterials.length > 0 ? (
        <div className="materialsGrid">
          {filteredMaterials.map((material) => (
            <WechatImageCard
              key={material.id}
              material={material}
              deleting={deletingId === material.id}
              onProbe={() => onProbeMaterial(material)}
              onDelete={() => onDeleteMaterial(material)}
            />
          ))}
        </div>
      ) : (
        <div className="materialsEmpty">
          <Image size={24} />
          <strong>{materials.length === 0 ? '暂无素材' : '没有匹配素材'}</strong>
          <p>{materials.length === 0 ? '编辑器里上传的正文图和封面图会显示在这里。' : '换个关键词或用途筛选试试。'}</p>
        </div>
      )}
    </section>
  );
}

function WechatImageCard({ material, deleting, onProbe, onDelete }: { material: WechatImageMaterial; deleting: boolean; onProbe: () => void; onDelete: () => void }) {
  const [src, setSrc] = useState(material.previewUrl || material.wechatUrl);
  const canFallback = Boolean(material.previewUrl && src !== material.previewUrl);
  useEffect(() => {
    setSrc(material.previewUrl || material.wechatUrl);
  }, [material.previewUrl, material.wechatUrl]);
  return (
    <article className="wechatImageCard">
      <div className="wechatImageThumb">
        {src ? (
          <img
            src={src}
            alt={material.originalName || '微信图片素材'}
            referrerPolicy="no-referrer"
            onError={() => {
              if (canFallback) setSrc(material.previewUrl);
            }}
          />
        ) : <span>media_id</span>}
      </div>
      <div>
        <strong>{material.originalName || (material.usageType === 'cover' ? '封面素材' : '正文图片')}</strong>
        <span>{material.usageType === 'cover' ? '封面永久素材' : '正文微信 URL'} · {formatBytes(material.sizeBytes)}</span>
        <code>{material.mediaId || material.wechatUrl || material.previewUrl}</code>
      </div>
      <div className="wechatImageStatus">
        <b className={material.displayStatus}>{imageStatusText(material.displayStatus)}</b>
        <small>{material.probeMessage || '等待探测'}</small>
      </div>
      <div className="wechatImageActions">
        <button type="button" onClick={onProbe} disabled={deleting}>重新探测</button>
        <button type="button" className="dangerButton" onClick={onDelete} disabled={deleting}>
          {deleting ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}
          {deleting ? '删除中' : '删除'}
        </button>
      </div>
    </article>
  );
}

function buildPublishMessage(result: PublishDraftResult, title: string) {
  return `${result.message || '已推送到公众号草稿箱'}：${title}`;
}

function resolveCoverPreview(value: string, materials: WechatImageMaterial[] = []) {
  const cleanValue = value.trim();
  if (!cleanValue) {
    return { src: '', label: '未上传封面', caption: '请先上传到公众号素材库' };
  }
  const material = materials.find((item) => item.mediaId === cleanValue || item.wechatUrl === cleanValue || item.previewUrl === cleanValue);
  if (material?.previewUrl) {
    return { src: material.previewUrl, label: '封面预览', caption: '已上传封面素材' };
  }
  if (material?.wechatUrl) {
    return { src: material.wechatUrl, label: '封面预览', caption: '已上传封面素材' };
  }
  if (cleanValue.startsWith('http://') || cleanValue.startsWith('https://') || cleanValue.startsWith('/')) {
    return { src: '', label: '非素材库封面', caption: '请上传到公众号素材库后使用 media_id' };
  }
  return { src: '', label: '已上传', caption: '微信素材 media_id，发布时使用' };
}

function coverPreviewSrc(value: string, materials: WechatImageMaterial[] = []) {
  return resolveCoverPreview(value, materials).src;
}

function imageStatusText(status: string) {
  const labels: Record<string, string> = {
    unchecked: '未探测',
    wechat_url_ok: '微信 URL 可显示',
    wechat_url_blocked: '微信 URL 受限',
    wechat_url_timeout: '加载超时',
    proxy_preview_ok: '代理预览',
    need_reupload: '需重传',
  };
  return labels[status] || status || '未探测';
}

function StatusPill({ status }: { status: string }) {
  const normalized = (status || '').toUpperCase();
  return <b className={`statusPill ${normalized.toLowerCase()}`}>{statusText(normalized)}</b>;
}

function articleStatusText(status: string) {
  return statusText((status || '').toUpperCase());
}

function statusText(status: string) {
  const labels: Record<string, string> = {
    DRAFT: '草稿',
    PUBLISHED: '已发布',
    SUCCESS: '成功',
    FAILED: '失败',
  };
  return labels[status] || status || '未知';
}

function maskSecret(value: string) {
  if (!value) return '未生成';
  if (value.length <= 8) return '••••••';
  return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}

function replaceWechatImageUrlsForPreview(html: string, materials: WechatImageMaterial[]) {
  if (!html || materials.length === 0) return html;
  let next = html;
  for (const material of materials) {
    if (!material.wechatUrl || !material.previewUrl) continue;
    next = next.split(escapeHtml(material.wechatUrl)).join(escapeHtml(material.previewUrl));
    next = next.split(material.wechatUrl).join(material.previewUrl);
  }
  return next;
}

function formatBytes(size: number) {
  if (!Number.isFinite(size) || size <= 0) return '未知大小';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function testImageDisplay(url: string): Promise<{ ok: true; width: number; height: number } | { ok: false; status: string; message: string }> {
  return new Promise((resolve) => {
    const image = new window.Image();
    const timer = window.setTimeout(() => {
      image.onload = null;
      image.onerror = null;
      resolve({ ok: false, status: 'wechat_url_timeout', message: '微信图片 URL 在当前网站加载超时，建议使用代理预览。' });
    }, 5000);
    image.referrerPolicy = 'no-referrer';
    image.onload = () => {
      window.clearTimeout(timer);
      if (image.naturalWidth > 10 && image.naturalHeight > 10) {
        resolve({ ok: true, width: image.naturalWidth, height: image.naturalHeight });
      } else {
        resolve({ ok: false, status: 'wechat_url_blocked', message: '微信图片返回了异常小图，可能被防盗链或风控替换。' });
      }
    };
    image.onerror = () => {
      window.clearTimeout(timer);
      resolve({ ok: false, status: 'wechat_url_blocked', message: '微信图片 URL 在当前网站无法直接显示，已建议降级代理预览。' });
    };
    image.src = `${url}${url.includes('?') ? '&' : '?'}_probe=${Date.now()}`;
  });
}

function AuthPage({
  form,
  loading,
  mode,
  message,
  onChange,
  onModeChange,
  onSubmit,
}: {
  form: AuthForm;
  loading: boolean;
  mode: AuthMode;
  message: string;
  onChange: (form: AuthForm) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const isRegister = mode === 'register';
  return (
    <section className="authPage">
      <section className="authAside">
        <span>AI SaaS</span>
        <h2>{isRegister ? '创建你的运营账号' : '欢迎回到工作台'}</h2>
        <p>{isRegister ? '注册后可以独立管理模板、公众号配置、文章草稿和发布记录。' : '用邮箱登录后继续管理公众号排版、素材和发布流程。'}</p>
        <div className="authHighlights">
          <div><strong>模板</strong><span>沉淀个人排版资产</span></div>
          <div><strong>公众号</strong><span>隔离账号配置与素材</span></div>
        </div>
      </section>
      <section className="authCard">
        <div className="authTitle">
          <div>
            <h2>{isRegister ? '注册工作台' : '登录工作台'}</h2>
            <p>{isRegister ? '使用邮箱创建账号，注册后自动进入个人主页。' : '请输入邮箱和密码进入工作台。'}</p>
          </div>
        </div>
        <Tabs.Root className="authModeTabs" value={mode} onValueChange={(value) => onModeChange(value as AuthMode)}>
          <Tabs.List aria-label="认证方式">
            <Tabs.Trigger value="login" asChild><button type="button">登录</button></Tabs.Trigger>
            <Tabs.Trigger value="register" asChild><button type="button">注册</button></Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      <form className="dialogForm" onSubmit={onSubmit}>
        <label className="stackField">
          邮箱
          <input type="email" value={form.email} onChange={(event) => onChange({ ...form, email: event.target.value })} autoFocus maxLength={128} placeholder="name@example.com" />
        </label>
        {isRegister && (
          <label className="stackField">
            昵称
            <input value={form.displayName} onChange={(event) => onChange({ ...form, displayName: event.target.value })} placeholder="不填默认使用邮箱" />
          </label>
        )}
        <label className="stackField">
          密码
          <input type="password" value={form.password} onChange={(event) => onChange({ ...form, password: event.target.value })} minLength={isRegister ? 6 : undefined} maxLength={64} />
        </label>
        {isRegister && <p className="formHint">邮箱将作为登录账号，密码至少 6 位。</p>}
        {message && <p className="inlineMessage">{message}</p>}
        <button className="primaryWide" type="submit" disabled={loading}>
          <LogIn size={18} />{loading ? (isRegister ? '注册中...' : '登录中...') : (isRegister ? '注册并登录' : '登录')}
        </button>
        <button className="textWide" type="button" onClick={() => onModeChange(isRegister ? 'login' : 'register')} disabled={loading}>
          {isRegister ? '已有账号，去登录' : '还没有账号，去注册'}
        </button>
      </form>
      </section>
    </section>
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
    <Dialog.Root open onOpenChange={(open) => {
      if (!open && !loading) onClose();
    }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modalLayer" />
        <Dialog.Content className="loginDialog themeSaveDialog">
      <form className="dialogForm" onSubmit={onSubmit}>
        <div className="modalTitle">
          <div>
            <Dialog.Title>保存主题</Dialog.Title>
            <Dialog.Description>保存当前编辑器里的完整主题样式</Dialog.Description>
          </div>
          <Dialog.Close asChild><button type="button" disabled={loading}>×</button></Dialog.Close>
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ProfilePage({
  user,
  loading,
  profileSaving,
  message,
  profileForm,
  templates,
  accounts,
  templateName,
  accountForm,
  selectedTemplateId,
  onProfileFormChange,
  onSaveProfile,
  onUploadAvatar,
  onTemplateNameChange,
  onSaveTemplate,
  onSetDefaultTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  onAccountFormChange,
  onSaveAccount,
  onUploadCover,
  deletingId,
  savingAction,
}: {
  user: LoginUser;
  loading: boolean;
  profileSaving: boolean;
  message: string;
  profileForm: ProfileForm;
  templates: ArticleTemplate[];
  accounts: WechatAccountConfig[];
  templateName: string;
  accountForm: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string };
  selectedTemplateId: string;
  onProfileFormChange: (form: ProfileForm) => void;
  onSaveProfile: () => void;
  onUploadAvatar: (file: File) => void;
  onTemplateNameChange: (name: string) => void;
  onSaveTemplate: () => void;
  onSetDefaultTemplate: () => void;
  onApplyTemplate: (template: ArticleTemplate) => void;
  onDeleteTemplate: (template: ArticleTemplate) => void;
  onAccountFormChange: (form: { id: string; name: string; appId: string; appSecret: string; author: string; defaultThumbMediaId: string }) => void;
  onSaveAccount: () => void;
  onUploadCover: (file: File) => void;
  deletingId: string;
  savingAction: string;
}) {
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const toggleSecret = (key: string) => setVisibleSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  const displayName = user.displayName || user.email || user.username;
  const initial = getProfileInitial(user);
  const primaryAccount = accounts[0];

  return (
    <section className="profilePage">
      <div className="profilePageHeader">
        <div className="profileIdentity">
          <div className="profileAvatar" aria-hidden="true">
            {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initial}
          </div>
          <div>
            <span>{user.role}</span>
            <h2>{displayName}</h2>
            <p>统一整理账号资料、排版模板和公众号配置。</p>
          </div>
        </div>
        <div className="profileStats">
          <div><strong>{user.email || user.username}</strong><span>邮箱</span></div>
          <div><strong>{templates.length}</strong><span>模板</span></div>
          <div><strong>{primaryAccount ? 1 : 0}</strong><span>公众号</span></div>
        </div>
      </div>
      {message && <p className="inlineMessage">{message}</p>}
      {loading && <ContentSkeleton variant="profile" rows={4} />}

      <Tabs.Root className="profileTabsCard" defaultValue="account">
        <Tabs.List className="profileTabs" aria-label="个人主页配置页签">
          <Tabs.Trigger value="account" asChild><button type="button"><User size={16} />账号信息</button></Tabs.Trigger>
          <Tabs.Trigger value="templates" asChild><button type="button"><Palette size={16} />排版模板</button></Tabs.Trigger>
          <Tabs.Trigger value="wechat" asChild><button type="button"><Settings size={16} />公众号配置</button></Tabs.Trigger>
        </Tabs.List>

        <div className="profileTabPanel">
          <Tabs.Content value="account" className="profileSection profileSectionCompact profileAccountPanel">
            <div className="profileSectionHead">
              <h3><User size={18} />账号信息</h3>
            </div>
            <div className="readonlyProfileRows">
              <span>邮箱</span>
              <strong>{user.email || user.username}</strong>
              <span>角色</span>
              <strong>{user.role}</strong>
            </div>
            <div className="profileAvatarEditor">
              <div className="profileAvatarPreview" aria-hidden="true">
                {profileForm.avatarUrl ? <img src={profileForm.avatarUrl} alt="" /> : <span>{initial}</span>}
              </div>
              <div className="profileAvatarFields">
                <label className="stackField">
                  头像 URL
                  <input value={profileForm.avatarUrl} maxLength={1024} onChange={(event) => onProfileFormChange({ ...profileForm, avatarUrl: event.target.value })} placeholder="https://..." />
                </label>
                <label className="avatarUploadButton">
                  <Camera size={16} />上传头像
                  <input type="file" accept="image/*" onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onUploadAvatar(file);
                    event.currentTarget.value = '';
                  }} />
                </label>
              </div>
            </div>
            <label className="stackField">
              昵称
              <input value={profileForm.displayName} maxLength={32} onChange={(event) => onProfileFormChange({ ...profileForm, displayName: event.target.value })} />
            </label>
            <label className="stackField">
              新密码
              <input type="password" value={profileForm.password} minLength={6} maxLength={64} onChange={(event) => onProfileFormChange({ ...profileForm, password: event.target.value })} placeholder="不修改请留空" />
            </label>
            <button className="secondaryWide" onClick={onSaveProfile} disabled={profileSaving}>
              {profileSaving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}{profileSaving ? '保存中' : '保存个人信息'}
            </button>
            <SensitiveField
              label="用户唯一 ID"
              value={user.uuid || `legacy-${user.id}`}
              visible={!!visibleSecrets.userUuid}
              onToggle={() => toggleSecret('userUuid')}
            />
          </Tabs.Content>

          <Tabs.Content value="templates" className="profileSection profileTemplatePanel">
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
                  <button className="iconDanger" onClick={() => onDeleteTemplate(template)} disabled={template.defaultTemplate || deletingId === template.id} title="删除模板">{deletingId === template.id ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}</button>
                </div>
              ))}
            </div>
            <button className="secondaryWide" onClick={onSetDefaultTemplate}>设为默认使用</button>
          </Tabs.Content>

          <Tabs.Content value="wechat" className="profileSection profileWechatPanel">
            <div className="profileSectionHead">
              <h3><Settings size={18} />公众号配置</h3>
              <button onClick={onSaveAccount} disabled={savingAction === 'account'}>{savingAction === 'account' ? <Loader2 className="spin" size={16} /> : <Save size={16} />}保存配置</button>
            </div>
            <p className="profileMuted">每个用户只能维护一个公众号配置，保存会更新当前配置。</p>
            <label className="stackField">公众号名称<input value={accountForm.name} onChange={(event) => onAccountFormChange({ ...accountForm, name: event.target.value })} /></label>
            <SensitiveInput
              label="AppID"
              value={accountForm.appId}
              placeholder="公众号 AppID"
              visible={!!visibleSecrets.accountAppId}
              onToggle={() => toggleSecret('accountAppId')}
              onChange={(value) => onAccountFormChange({ ...accountForm, appId: value })}
            />
            <SensitiveInput
              label="AppSecret"
              value={accountForm.appSecret}
              placeholder={accountForm.id ? '留空则保持原密钥' : '公众号 AppSecret'}
              visible={!!visibleSecrets.accountAppSecret}
              onToggle={() => toggleSecret('accountAppSecret')}
              onChange={(value) => onAccountFormChange({ ...accountForm, appSecret: value })}
            />
            <label className="stackField">默认作者<input value={accountForm.author} onChange={(event) => onAccountFormChange({ ...accountForm, author: event.target.value })} /></label>
            <figure className="coverPreview accountCoverPreview">
              {coverPreviewSrc(accountForm.defaultThumbMediaId) ? (
                <img src={coverPreviewSrc(accountForm.defaultThumbMediaId)} alt="默认封面" />
              ) : (
                <span className="coverPreviewPlaceholder"><Image size={18} />未上传封面</span>
              )}
              <figcaption>{accountForm.defaultThumbMediaId ? '当前封面素材已配置' : '请上传公众号素材库封面'}</figcaption>
            </figure>
            <label className="stackField">上传默认封面到公众号素材库<input type="file" accept="image/*" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUploadCover(file);
              event.currentTarget.value = '';
            }} /></label>
            <label className="stackField">封面素材 media_id<input value={accountForm.defaultThumbMediaId} onChange={(event) => onAccountFormChange({ ...accountForm, defaultThumbMediaId: event.target.value })} /></label>
            {deletingId === accountForm.id && <p className="profileMuted">配置处理中...</p>}
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </section>
  );
}

function SensitiveField({ label, value, visible, onToggle }: { label: string; value: string; visible: boolean; onToggle: () => void }) {
  return (
    <label className="stackField sensitiveField">
      {label}
      <div className="secretControl">
        <code>{visible ? value : maskSecret(value)}</code>
        <button type="button" onClick={onToggle} aria-label={visible ? `隐藏${label}` : `显示${label}`} title={visible ? `隐藏${label}` : `显示${label}`}>
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
  );
}

function SensitiveInput({
  label,
  value,
  placeholder,
  visible,
  onToggle,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  visible: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <label className="stackField sensitiveField">
      {label}
      <div className="secretControl">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
        <button type="button" onClick={onToggle} aria-label={visible ? `隐藏${label}` : `显示${label}`} title={visible ? `隐藏${label}` : `显示${label}`}>
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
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

function MarkdownEditor({
  value,
  onChange,
  onUploadPastedImage,
}: {
  value: string;
  onChange: React.Dispatch<React.SetStateAction<string>>;
  onUploadPastedImage: (file: File) => Promise<string>;
}) {
  const [cursor, setCursor] = useState({ start: 0, end: 0 });
  const [imagePasteState, setImagePasteState] = useState('');
  const selectedLength = Math.max(0, cursor.end - cursor.start);
  const beforeCursor = value.slice(0, cursor.start);
  const lineNumber = beforeCursor.split('\n').length;
  const columnNumber = beforeCursor.length - beforeCursor.lastIndexOf('\n');
  const editorPlugin = useMemo<BytemdPlugin>(() => ({
    editorEffect(ctx) {
      const updateCursor = () => {
        const cursorHead = ctx.editor.getCursor('head');
        const cursorAnchor = ctx.editor.getCursor('anchor');
        const head = ctx.editor.indexFromPos(cursorHead);
        const anchor = ctx.editor.indexFromPos(cursorAnchor);
        setCursor({ start: Math.min(head, anchor), end: Math.max(head, anchor) });
      };
      const pasteHandler = (_editor: BytemdEditorContext['editor'], event: ClipboardEvent) => {
        const clipboardData = event.clipboardData;
        if (!clipboardData) return;

        const imageFiles = getClipboardImageFiles(clipboardData);
        if (imageFiles.length > 0) {
          event.preventDefault();
          void pasteImagesIntoEditor(ctx, imageFiles, onUploadPastedImage, setImagePasteState, setCursor);
          return;
        }

        const html = clipboardData.getData('text/html');
        if (!html.trim()) return;

        const markdown = convertRichHtmlToMarkdown(html);
        if (!markdown) return;

        event.preventDefault();
        replaceEditorSelection(ctx, markdown, setCursor);
      };

      updateCursor();
      ctx.editor.on('cursorActivity', updateCursor);
      ctx.editor.on('paste', pasteHandler);
      return () => {
        ctx.editor.off('cursorActivity', updateCursor);
        ctx.editor.off('paste', pasteHandler);
      };
    },
  }), [onUploadPastedImage]);
  const editorPlugins = useMemo(() => [...bytemdPlugins, editorPlugin], [editorPlugin]);

  return (
    <div className="markdownEditor">
      <Editor
        value={value}
        plugins={editorPlugins}
        locale={bytemdLocale}
        mode="split"
        placeholder="输入或粘贴 Markdown 内容"
        previewDebounce={120}
        editorConfig={{
          lineWrapping: true,
          spellcheck: false,
        }}
        onChange={onChange}
      />
      <div className="markdownEditorStatus">
        <span>第 {lineNumber} 行，第 {columnNumber} 列</span>
        <span>{imagePasteState || (selectedLength > 0 ? `已选 ${selectedLength} 字符` : `${value.split(/\s+/).filter(Boolean).length} 词`)}</span>
      </div>
    </div>
  );
}

function getClipboardImageFiles(clipboardData: DataTransfer) {
  const files = Array.from(clipboardData.files).filter((file) => file.type.startsWith('image/'));
  if (files.length > 0) return files;
  return Array.from(clipboardData.items)
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item, index) => item.getAsFile() || new File([], `pasted-image-${index + 1}.${extensionFromMime(item.type)}`, { type: item.type }))
    .filter((file) => file.size > 0);
}

function replaceEditorSelection(
  ctx: BytemdEditorContext,
  text: string,
  setCursor: React.Dispatch<React.SetStateAction<{ start: number; end: number }>>,
) {
  const from = ctx.editor.getCursor('from');
  const to = ctx.editor.getCursor('to');
  const start = ctx.editor.indexFromPos(from);
  ctx.editor.replaceRange(text, from, to);
  const nextCursor = start + text.length;
  ctx.editor.focus();
  ctx.editor.setCursor(ctx.editor.posFromIndex(nextCursor));
  setCursor({ start: nextCursor, end: nextCursor });
  return { start, text };
}

async function pasteImagesIntoEditor(
  ctx: BytemdEditorContext,
  files: File[],
  onUploadPastedImage: (file: File) => Promise<string>,
  setImagePasteState: React.Dispatch<React.SetStateAction<string>>,
  setCursor: React.Dispatch<React.SetStateAction<{ start: number; end: number }>>,
) {
  const placeholders = files.map((file, index) => {
    const name = file.name || `pasted-image-${index + 1}.${extensionFromMime(file.type)}`;
    return `![${escapeMarkdownAttribute(name)}](上传中...)`;
  });
  const block = `\n\n${placeholders.join('\n\n')}\n\n`;
  const inserted = replaceEditorSelection(ctx, block, setCursor);
  setImagePasteState(files.length > 1 ? `正在上传 ${files.length} 张图片...` : '正在上传图片...');

  const markdownImages = await Promise.all(files.map(async (file, index) => {
    const alt = file.name || `粘贴图片 ${index + 1}`;
    try {
      const url = await onUploadPastedImage(file);
      return `![${escapeMarkdownAttribute(alt)}](${url})`;
    } catch (error) {
      return `<!-- 图片上传微信失败：${escapeHtmlComment(getApiErrorMessage(error, '上传失败'))} -->`;
    }
  }));

  const replacement = `\n\n${markdownImages.join('\n\n')}\n\n`;
  const currentValue = ctx.editor.getValue();
  const placeholderIndex = currentValue.indexOf(block, inserted.start);
  if (placeholderIndex >= 0) {
    ctx.editor.replaceRange(
      replacement,
      ctx.editor.posFromIndex(placeholderIndex),
      ctx.editor.posFromIndex(placeholderIndex + block.length),
    );
    const nextCursor = placeholderIndex + replacement.length;
    ctx.editor.setCursor(ctx.editor.posFromIndex(nextCursor));
    setCursor({ start: nextCursor, end: nextCursor });
  }

  const failedCount = markdownImages.filter((item) => item.startsWith('<!-- 图片上传微信失败')).length;
  setImagePasteState(failedCount > 0 ? `${failedCount} 张图片上传失败` : '图片已上传微信并插入');
  window.setTimeout(() => setImagePasteState(''), 1800);
}

function ensureImageFilename(file: File) {
  if (file.name && file.name.includes('.')) return file;
  const extension = extensionFromMime(file.type);
  return new File([file], `pasted-image-${Date.now()}.${extension}`, { type: file.type || 'image/png' });
}

function extensionFromMime(mimeType: string) {
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return 'jpg';
  if (mimeType === 'image/gif') return 'gif';
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/svg+xml') return 'svg';
  return 'png';
}

function escapeHtmlComment(value: string) {
  return value.replace(/-->/g, '--&gt;').replace(/\n/g, ' ');
}

function convertRichHtmlToMarkdown(html: string) {
  if (!html.trim()) return '';

  const template = document.createElement('template');
  template.innerHTML = html;
  normalizePastedHtml(template.content);

  const turndown = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
    strongDelimiter: '**',
  });

  turndown.keep(['u']);
  turndown.addRule('lineBreak', {
    filter: 'br',
    replacement: () => '\n',
  });
  turndown.addRule('emptyInline', {
    filter: (node) => ['SPAN', 'FONT', 'B', 'STRONG', 'I', 'EM'].includes(node.nodeName) && !node.textContent?.trim() && !hasMeaningfulMedia(node),
    replacement: () => '',
  });
  turndown.addRule('figureImage', {
    filter: (node) => node.nodeName === 'FIGURE' && Boolean((node as HTMLElement).querySelector('img')),
    replacement: (_content, node) => {
      const image = (node as HTMLElement).querySelector<HTMLImageElement>('img');
      if (!image?.src) return '';
      const caption = (node as HTMLElement).querySelector('figcaption')?.textContent?.trim();
      const alt = image.alt || caption || '图片';
      return `\n\n![${escapeMarkdownAttribute(alt)}](${image.src})${caption ? `\n\n${caption}` : ''}\n\n`;
    },
  });
  turndown.addRule('fencedCode', {
    filter: (node) => node.nodeName === 'PRE',
    replacement: (_content, node) => {
      const code = (node.textContent || '').replace(/\n+$/, '');
      return code ? `\n\n\`\`\`\n${code}\n\`\`\`\n\n` : '';
    },
  });

  return tidyPastedMarkdown(turndown.turndown(template.innerHTML));
}

function normalizePastedHtml(root: DocumentFragment) {
  root.querySelectorAll('meta,style,script,link,xml').forEach((node) => node.remove());
  root.querySelectorAll<HTMLElement>('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      if (attribute.name.startsWith('data-') || attribute.name.startsWith('aria-')) return;
      if (['href', 'src', 'alt', 'title', 'rowspan', 'colspan'].includes(attribute.name)) return;
      element.removeAttribute(attribute.name);
    });
  });

  root.querySelectorAll<HTMLElement>('b').forEach((node) => replaceTag(node, 'strong'));
  root.querySelectorAll<HTMLElement>('i').forEach((node) => replaceTag(node, 'em'));
  root.querySelectorAll<HTMLElement>('div').forEach((node) => {
    if (node.querySelector('p,div,section,article,table,ul,ol,pre,blockquote,h1,h2,h3,h4,h5,h6')) return;
    replaceTag(node, 'p');
  });
}

function replaceTag(source: HTMLElement, tagName: string) {
  const target = document.createElement(tagName);
  Array.from(source.attributes).forEach((attribute) => target.setAttribute(attribute.name, attribute.value));
  target.append(...Array.from(source.childNodes));
  source.replaceWith(target);
}

function hasMeaningfulMedia(node: Node) {
  return node instanceof HTMLElement && Boolean(node.querySelector('img,video,audio,iframe,svg'));
}

function escapeMarkdownAttribute(value: string) {
  return value.replace(/[\[\]\n\r]/g, ' ').trim();
}

function tidyPastedMarkdown(markdown: string) {
  return markdown
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+|\s+$/g, '');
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

async function loadMermaid() {
  const module = await import('mermaid');
  return module.default;
}

function renderMermaidBlocks(container: HTMLElement, theme: MermaidRenderTheme) {
  container.querySelectorAll<HTMLElement>('.mermaidDiagram[data-mermaid-source]').forEach((block) => {
    const source = block.dataset.mermaidSource || '';
    const renderKey = JSON.stringify({ source, theme });
    if (!source || block.dataset.renderKey === renderKey) return;

    block.dataset.renderKey = renderKey;
    block.innerHTML = '<span class="mermaidLoading">图表渲染中...</span>';
    block.closest<HTMLElement>('.mermaidPreview')?.classList.remove('mermaidError');

    loadMermaid()
      .then((mermaid) => {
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
        return mermaid.render(id, source);
      })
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

function createProfileForm(user: LoginUser | null): ProfileForm {
  return {
    displayName: user?.displayName || user?.email || user?.username || '',
    avatarUrl: user?.avatarUrl || '',
    password: '',
  };
}

function persistLoginUser(user: LoginUser) {
  window.localStorage.setItem('auth-token', user.token);
  window.localStorage.setItem('userInfo', JSON.stringify(user));
}

function clearStoredLogin() {
  window.localStorage.removeItem('auth-token');
  window.localStorage.removeItem('userInfo');
}

function readStoredUser(): LoginUser | null {
  const token = window.localStorage.getItem('auth-token');
  const rawUser = window.localStorage.getItem('userInfo');
  if (!token || !rawUser) return null;
  try {
    const parsed = JSON.parse(rawUser) as Partial<LoginUser>;
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null;
    return { ...parsed, token } as LoginUser;
  } catch {
    clearStoredLogin();
    return null;
  }
}

function getProfileInitial(user: LoginUser | null) {
  const displayName = user?.displayName || user?.email || user?.username || '';
  return (displayName.trim().slice(0, 1) || 'U').toUpperCase();
}

function useDelayedFlag(active: boolean, delay = 160) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setVisible(true), delay);
    return () => window.clearTimeout(timer);
  }, [active, delay]);
  return visible;
}

function validateAuthForm(form: AuthForm, mode: AuthMode) {
  const email = form.email.trim();
  if (!email) return '邮箱不能为空。';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return '请输入正确的邮箱格式。';
  if (!form.password) return '密码不能为空。';
  if (mode === 'register') {
    if (form.password.length < 6) return '密码至少 6 位。';
    if (form.password.length > 64) return '密码最多 64 位。';
    if (form.displayName.trim().length > 32) return '昵称最多 32 个字符。';
  }
  return '';
}

function validateProfileForm(form: ProfileForm) {
  if (!form.displayName.trim()) return '昵称不能为空。';
  if (form.displayName.trim().length > 32) return '昵称最多 32 个字符。';
  if (form.password && form.password.length < 6) return '新密码至少 6 位。';
  if (form.password.length > 64) return '新密码最多 64 位。';
  return '';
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

function getTemplateSummary(template: ArticleTemplate) {
  const settings = template.settings as SavedStyleSettings;
  const themeKey = isThemeKey(settings.themeKey) ? settings.themeKey : undefined;
  const presetTheme = themeKey && themeKey !== 'custom' ? themes[themeKey] : undefined;
  const primaryColor = typeof settings.customColor === 'string'
    ? settings.customColor
    : readString(template.theme?.color, readString(template.theme?.primary, presetTheme?.color || themes.orange.color));
  const softColor = readString(template.theme?.soft, presetTheme?.soft || mixHex(primaryColor, '#ffffff', 0.08));
  const elements = isElementSettingsRecord(settings.elements)
    ? settings.elements
    : isWechatCopyOptions(settings.copyOptions)
      ? settings.copyOptions.elements
      : cloneElementSettings(baseSettings);
  const body = elements.body || baseSettings.body;
  const h1 = elements.h1 || baseSettings.h1;
  const quote = elements.quote || baseSettings.quote;
  const code = elements.code || baseSettings.code;
  const background = isBackgroundKey(settings.background) ? settings.background : 'white';
  const themeName = themeKey === 'custom' ? '自定义配色' : presetTheme?.name || template.name;

  return {
    primaryColor,
    softColor,
    themeName,
    backgroundLabel: getBackgroundLabel(background),
    codeHighlight: typeof settings.codeHighlight === 'boolean'
      ? settings.codeHighlight
      : isWechatCopyOptions(settings.copyOptions)
        ? settings.copyOptions.codeHighlight
        : true,
    stats: [
      { label: '正文字号', value: `${body.fontSize || baseSettings.body.fontSize}px` },
      { label: '段间距', value: String(typeof settings.lineGap === 'number' ? settings.lineGap : 1) },
      { label: '圆角', value: `${typeof settings.radius === 'number' ? settings.radius : 12}px` },
    ],
    styles: [
      { label: '标题', value: getStyleName('h1', h1.style) },
      { label: '引用', value: getStyleName('quote', quote.style) },
      { label: '代码', value: getStyleName('code', code.style) },
    ],
  };
}

function getBackgroundLabel(key: BackgroundKey) {
  const labels: Record<BackgroundKey, string> = {
    white: '白色背景',
    warm: '暖色背景',
    pink: '浅粉背景',
    border: '边框底色',
  };
  return labels[key];
}

function getStyleName(element: ElementKey, index: number) {
  if (element === 'h1' || element === 'h2' || element === 'h3') return titleStyles[index] || titleStyles[0];
  if (element === 'code') return codeStyles[index] || codeStyles[0];
  if (element === 'ul' || element === 'ol') return listStyles[index] || listStyles[0];
  if (element === 'image') return imageStyles[index] || imageStyles[0];
  if (element === 'link') return linkStyles[index] || linkStyles[0];
  return genericStyles[index] || genericStyles[0];
}

function readString(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function upsertById<T extends { id: string }>(rows: T[], row: T) {
  const index = rows.findIndex((item) => item.id === row.id);
  if (index === -1) return [row, ...rows];
  return rows.map((item) => item.id === row.id ? row : item);
}

function markDefaultTemplate(rows: ArticleTemplate[], template: ArticleTemplate) {
  const nextTemplate = { ...template, defaultTemplate: true };
  const rowsWithTemplate = upsertById(rows, nextTemplate);
  return rowsWithTemplate.map((item) => item.id === nextTemplate.id ? nextTemplate : { ...item, defaultTemplate: false });
}

function summarizeArticles(rows: SavedArticle[]) {
  return rows.reduce(
    (stats, article) => {
      stats.total += 1;
      if (article.status === 'DRAFT') stats.draft += 1;
      if (article.status === 'PUBLISHED') stats.published += 1;
      return stats;
    },
    { total: 0, draft: 0, published: 0 }
  );
}

function filterDefaultPlaceholderAccounts(rows: WechatAccountConfig[]) {
  const hasRealAccount = rows.some((account) => account.id !== 'acc_default');
  return hasRealAccount ? rows.filter((account) => account.id !== 'acc_default') : rows;
}

function createEmptyAccountForm(user: LoginUser | null) {
  return {
    id: '',
    name: '我的公众号',
    appId: '',
    appSecret: '',
    author: user?.displayName || user?.email || user?.username || '',
    defaultThumbMediaId: '',
  };
}

function getAppRoute(hash: string): AppRoute {
  const clean = hash.split('?')[0];
  if (clean === '#/editor' || clean === '') return clean === '' ? 'dashboard' : 'editor';
  if (clean === '#/style-learning') return 'style-learning';
  if (clean === '#/articles/preview') return 'article-preview';
  if (clean === '#/articles') return 'articles';
  if (clean === '#/templates') return 'templates';
  if (clean === '#/materials') return 'materials';
  if (clean === '#/accounts') return 'profile';
  if (clean === '#/publish-records') return 'publish-records';
  if (clean === '#/announcements') return 'announcements';
  if (clean === '#/profile') return 'profile';
  if (clean === '#/guide') return 'guide';
  if (clean === '#/login') return 'login';
  if (clean === '#/register') return 'register';
  return 'dashboard';
}

function getEditorArticleId(hash: string) {
  return getRouteArticleId(hash);
}

function getArticlePreviewId(hash: string) {
  return getRouteArticleId(hash);
}

function getRouteArticleId(hash: string) {
  const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  if (!query) return '';
  const params = new URLSearchParams(query);
  return params.get('articleId') || params.get('id') || '';
}

function getRouteTitle(route: AppRoute) {
  const titles: Record<AppRoute, string> = {
    dashboard: '运营工作台',
    editor: '排版编辑',
    'style-learning': '样式复制',
    articles: '文章库',
    'article-preview': '文章预览',
    templates: '模板中心',
    materials: '素材库',
    accounts: '公众号配置',
    'publish-records': '发布记录',
    announcements: '系统公告',
    profile: '个人主页',
    guide: '使用说明',
    login: '登录工作台',
    register: '注册工作台',
  };
  return titles[route];
}

function getRouteEyebrow(route: AppRoute) {
  if (route === 'editor') return '内容生产';
  if (route === 'style-learning') return '增长研究';
  if (route === 'article-preview') return '公众号视角';
  if (route === 'profile') return '账号中心';
  if (route === 'login' || route === 'register') return '账号入口';
  if (route === 'guide') return '上手路径';
  if (route === 'announcements') return '全局通知';
  if (route === 'accounts' || route === 'publish-records' || route === 'materials') return '发布配置';
  return '公众号全流程';
}

function getUnreadAnnouncementCountFromStorage(announcements: SystemAnnouncement[]) {
  const readKeys = getStoredAnnouncementReadKeys();
  return announcements.filter((item) => !readKeys.includes(getAnnouncementStorageKey(item))).length;
}

function markVisibleAnnouncementsRead(announcements: SystemAnnouncement[]) {
  if (announcements.length === 0) return;
  const merged = new Set([...getStoredAnnouncementReadKeys(), ...announcements.map(getAnnouncementStorageKey)]);
  window.localStorage.setItem('system-announcements-read-keys', JSON.stringify([...merged].slice(-200)));
}

function getStoredAnnouncementReadKeys() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem('system-announcements-read-keys') || '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

function getAnnouncementStorageKey(item: SystemAnnouncement) {
  if (item.id) return `id:${item.id}`;
  return `hash:${hashText([item.publishDate, item.content, item.extra || '', item.type || 'default'].join('|'))}`;
}

function hashText(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) - hash + input.charCodeAt(index)) | 0;
  }
  return hash.toString(36);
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

function formatTableDate(value: string) {
  if (!value) return '刚刚';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function isNetworkUnavailable(error: unknown) {
  return error instanceof TypeError && error.message.toLowerCase().includes('fetch');
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
