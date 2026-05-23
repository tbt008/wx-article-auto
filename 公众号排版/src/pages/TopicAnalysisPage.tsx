import { useEffect, useState } from 'react';
import { ArrowLeft, BarChart3, CheckCircle2, Loader2, RefreshCw, Search, Trash2, Wand2 } from 'lucide-react';
import { apiDelete, apiGet, apiPost } from '../api';

type TopicAnalysis = {
  id: string;
  keyword: string;
  range: string;
  status: string;
  progress: number;
  articleCount: number;
  insights: string[];
  createdAt: string;
};

type TopicArticle = {
  id: string;
  title: string;
  url: string;
  readCount: number;
  likeCount: number;
  interactionRate: number;
};

type TopicDetail = {
  report: TopicAnalysis;
  likeTop: TopicArticle[];
  interactionTop: TopicArticle[];
  articles: TopicArticle[];
  insights: string[];
};

export function TopicAnalysisPage() {
  const [keyword, setKeyword] = useState('公众号矩阵');
  const [range, setRange] = useState('最近 7 天');
  const [reports, setReports] = useState<TopicAnalysis[]>([]);
  const [detail, setDetail] = useState<TopicDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void loadReports();
  }, []);

  async function loadReports() {
    const list = await apiGet<TopicAnalysis[]>('/api/topic-analyses');
    setReports(list);
    if (list[0]) await openDetail(list[0].id);
  }

  async function createReport() {
    if (!keyword.trim()) return;
    setLoading(true);
    try {
      const report = await apiPost<TopicAnalysis>('/api/topic-analyses', { keyword, range });
      setReports((prev) => [report, ...prev]);
      await openDetail(report.id);
    } finally {
      setLoading(false);
    }
  }

  async function openDetail(id: string) {
    setDetail(await apiGet<TopicDetail>(`/api/topic-analyses/${id}`));
  }

  async function rerun(id: string) {
    const report = await apiPost<TopicAnalysis>(`/api/topic-analyses/${id}/rerun`, {});
    setReports((prev) => [report, ...prev.filter((item) => item.id !== id)]);
    await openDetail(report.id);
  }

  async function remove(id: string) {
    await apiDelete(`/api/topic-analyses/${id}`);
    setReports((prev) => prev.filter((item) => item.id !== id));
    if (detail?.report.id === id) setDetail(null);
  }

  function useArticle(url: string) {
    window.location.hash = `#/style-learning?url=${encodeURIComponent(url)}`;
  }

  return (
    <main className="standalonePage topicAnalysisPage">
      <header className="standaloneHeader">
        <button onClick={() => { window.location.hash = ''; }}><ArrowLeft size={18} />返回原编辑器</button>
        <div><h1>选题分析</h1><p>输入关键词，获取热门文章分析与选题洞察</p></div>
        <button className="primaryButton" onClick={createReport} disabled={loading}>{loading ? <Loader2 className="spin" size={18} /> : <Search size={18} />}开始分析</button>
      </header>

      <section className="topicShell">
        <div className="topicMain">
          <section className="historyBand">
            <strong>历史关键词</strong>
            {['公众号矩阵', '跨境电商', 'AI 工具', '新媒体运营'].map((item) => <button key={item} onClick={() => setKeyword(item)}>{item}</button>)}
          </section>
          <section className="analysisBox">
            <h2>新建分析</h2>
            <div className="analysisForm">
              <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="输入关键词，如：AI 工具、跨境电商..." />
              <select value={range} onChange={(event) => setRange(event.target.value)}>
                <option>最近 7 天</option>
                <option>最近 30 天</option>
                <option>最近 90 天</option>
              </select>
              <button className="primaryButton" onClick={createReport}><BarChart3 size={18} />开始分析</button>
            </div>
            <div className="stepRow"><span><CheckCircle2 size={16} />获取文章</span><span><CheckCircle2 size={16} />排行榜</span><span><CheckCircle2 size={16} />洞察</span></div>
          </section>
          <section className="reportList">
            <h2>分析报告</h2>
            {reports.length === 0 && <div className="emptyState">暂无报告，输入关键词开始分析。</div>}
            {reports.map((report) => (
              <article key={report.id} className={detail?.report.id === report.id ? 'active' : ''} onClick={() => openDetail(report.id)}>
                <div><h3>{report.keyword}</h3><p>{report.articleCount} 篇文章 · {formatDate(report.createdAt)}</p></div>
                <span>{report.status === 'COMPLETED' ? '已完成' : report.status}</span>
                <button onClick={(event) => { event.stopPropagation(); rerun(report.id); }}><RefreshCw size={16} />重新分析</button>
                <button onClick={(event) => { event.stopPropagation(); remove(report.id); }}><Trash2 size={16} />删除</button>
              </article>
            ))}
          </section>
        </div>

        <aside className="topicDetail">
          {!detail && <div className="emptyState">选择一份报告查看详情。</div>}
          {detail && (
            <>
              <h2>分析报告详情</h2>
              <div className="rankGrid">
                <RankPanel title="点赞 TOP5" articles={detail.likeTop} metric="like" onUseArticle={useArticle} />
                <RankPanel title="互动率 TOP5" articles={detail.interactionTop} metric="rate" onUseArticle={useArticle} />
              </div>
              <section className="insightBox">{detail.insights.map((item) => <p key={item}>{item}</p>)}</section>
              <section className="articleTable">
                <h3>全部文章（{detail.articles.length} 篇）</h3>
                {detail.articles.map((article, index) => (
                  <div key={article.id}>
                    <b>{index + 1}</b>
                    <button onClick={() => useArticle(article.url)}>{article.title}</button>
                    <span>{article.readCount.toLocaleString()}</span>
                    <span>{article.likeCount}</span>
                    <span>{article.interactionRate.toFixed(2)}%</span>
                  </div>
                ))}
              </section>
            </>
          )}
        </aside>
      </section>
    </main>
  );
}

function RankPanel({ title, articles, metric, onUseArticle }: { title: string; articles: TopicArticle[]; metric: 'like' | 'rate'; onUseArticle: (url: string) => void }) {
  return (
    <section className="rankPanel">
      <h3>{title}</h3>
      {articles.map((article) => (
        <button key={article.id} onClick={() => onUseArticle(article.url)}>
          <strong>{article.title}</strong>
          <span>{metric === 'like' ? `${article.likeCount} 赞` : `${article.interactionRate.toFixed(2)}%`} · {article.readCount.toLocaleString()} 阅读</span>
        </button>
      ))}
    </section>
  );
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '';
}
