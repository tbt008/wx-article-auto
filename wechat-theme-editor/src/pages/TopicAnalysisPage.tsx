import { useEffect, useRef, useState } from 'react';
import { Button, Input, Message, Select } from '@arco-design/web-react';
import { ArrowLeft, BarChart3, CheckCircle2, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPost } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
const Option = Select.Option;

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
  const [busyId, setBusyId] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [deleteReport, setDeleteReport] = useState<TopicAnalysis | null>(null);
  const detailRequestRef = useRef(0);

  useEffect(() => {
    void loadReports();
  }, []);

  async function loadReports() {
    setMessage('');
    try {
      const list = await apiGet<TopicAnalysis[]>('/api/topic-analyses');
      setReports(list);
      if (list[0]) await openDetail(list[0].id, false);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '分析报告加载失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    }
  }

  async function createReport() {
    if (!keyword.trim()) {
      setMessage('请先输入关键词');
      Message.warning('请先输入关键词');
      return;
    }
    if (loading) return;
    setLoading(true);
    setMessage('');
    try {
      const report = await apiPost<TopicAnalysis>('/api/topic-analyses', { keyword, range });
      setReports((prev) => [report, ...prev]);
      await openDetail(report.id, false);
      setMessage(`分析完成：${report.keyword}`);
      Message.success(`分析完成：${report.keyword}`);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '创建分析失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setLoading(false);
    }
  }

  async function openDetail(id: string, showSuccess = true) {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setBusyId(id);
    setDetailLoading(true);
    setMessage('');
    try {
      const nextDetail = await apiGet<TopicDetail>(`/api/topic-analyses/${id}`);
      if (requestId !== detailRequestRef.current) return;
      setDetail(nextDetail);
      if (showSuccess) {
        setMessage(`已打开报告：${nextDetail.report.keyword}`);
        Message.success(`已打开报告：${nextDetail.report.keyword}`);
      }
    } catch (error) {
      if (requestId !== detailRequestRef.current) return;
      const nextMessage = error instanceof Error ? error.message : '报告详情加载失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      if (requestId === detailRequestRef.current) {
        setBusyId('');
        setDetailLoading(false);
      }
    }
  }

  async function rerun(id: string) {
    if (busyId) return;
    setBusyId(id);
    setMessage('');
    try {
      const report = await apiPost<TopicAnalysis>(`/api/topic-analyses/${id}/rerun`, {});
      setReports((prev) => [report, ...prev.filter((item) => item.id !== id)]);
      await openDetail(report.id, false);
      setMessage(`重新分析完成：${report.keyword}`);
      Message.success(`重新分析完成：${report.keyword}`);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '重新分析失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setBusyId('');
      setDeleteReport(null);
    }
  }

  async function remove(id: string) {
    if (busyId) return;
    setBusyId(id);
    setMessage('');
    try {
      await apiDelete(`/api/topic-analyses/${id}`);
      setReports((prev) => prev.filter((item) => item.id !== id));
      if (detail?.report.id === id) setDetail(null);
      setMessage('分析报告已删除');
      Message.success('分析报告已删除');
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '删除失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setBusyId('');
    }
  }

  function useArticle(url: string) {
    window.location.hash = `#/style-learning?url=${encodeURIComponent(url)}`;
    setMessage('已跳转到样式复制');
    Message.info('已跳转到样式复制');
  }

  return (
    <main className="standalonePage topicAnalysisPage">
      <header className="standaloneHeader">
        <Button onClick={() => { window.location.hash = ''; }}><ArrowLeft size={18} />返回原编辑器</Button>
        <div><h1>选题分析</h1><p>输入关键词，获取热门文章分析与选题洞察</p></div>
        <Button className="primaryButton" type="primary" onClick={createReport} disabled={loading}>{loading ? <Loader2 className="spin" size={18} /> : <Search size={18} />}开始分析</Button>
      </header>
      {message && <div className="toastNotice" role="status">{message}</div>}

      <section className="topicShell">
        <div className="topicMain">
          <section className="historyBand">
            <strong>历史关键词</strong>
            {['公众号矩阵', '跨境电商', 'AI 工具', '新媒体运营'].map((item) => <Button key={item} onClick={() => setKeyword(item)}>{item}</Button>)}
          </section>
          <section className="analysisBox">
            <h2>新建分析</h2>
            <div className="analysisForm">
              <Input value={keyword} onChange={setKeyword} placeholder="输入关键词，如：AI 工具、跨境电商..." />
              <Select value={range} onChange={setRange}>
                <Option value="最近 7 天">最近 7 天</Option>
                <Option value="最近 30 天">最近 30 天</Option>
                <Option value="最近 90 天">最近 90 天</Option>
              </Select>
              <Button className="primaryButton" type="primary" onClick={createReport} disabled={loading}>{loading ? <Loader2 className="spin" size={18} /> : <BarChart3 size={18} />}开始分析</Button>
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
                <Button disabled={busyId === report.id} onClick={(event) => { event.stopPropagation(); void rerun(report.id); }}>{busyId === report.id ? <Loader2 className="spin" size={16} /> : <RefreshCw size={16} />}重新分析</Button>
                <Button status="danger" disabled={busyId === report.id} onClick={(event) => { event.stopPropagation(); setDeleteReport(report); }}><Trash2 size={16} />删除</Button>
              </article>
            ))}
          </section>
        </div>

        <aside className="topicDetail">
          {detailLoading && <div className="inlineNotice">正在加载报告详情...</div>}
          {!detail && !detailLoading && <div className="emptyState">选择一份报告查看详情。</div>}
          {detail && (
            <>
              <h2>分析报告详情</h2>
              <div className="rankGrid">
                <RankPanel title="最新文章 TOP5" articles={detail.likeTop} onUseArticle={useArticle} />
                <RankPanel title="真实样本 TOP5" articles={detail.interactionTop} onUseArticle={useArticle} />
              </div>
              <section className="insightBox">{detail.insights.map((item) => <p key={item}>{item}</p>)}</section>
              <section className="articleTable">
                <h3>全部文章（{detail.articles.length} 篇）</h3>
                {detail.articles.map((article, index) => (
                  <div key={article.id}>
                    <b>{index + 1}</b>
                    <button onClick={() => useArticle(article.url)}>{article.title}</button>
                    <span>{article.readCount > 0 ? article.readCount.toLocaleString() : '公开页未提供'}</span>
                    <span>{article.likeCount > 0 ? article.likeCount : '未提供'}</span>
                    <span>{article.interactionRate > 0 ? `${article.interactionRate.toFixed(2)}%` : '未提供'}</span>
                  </div>
                ))}
              </section>
            </>
          )}
        </aside>
      </section>
      <ConfirmDialog
        open={!!deleteReport}
        title="删除分析报告"
        description={deleteReport ? `确定删除“${deleteReport.keyword}”的分析报告吗？删除后不可恢复。` : ''}
        loading={!!busyId && busyId === deleteReport?.id}
        onOpenChange={(open) => {
          if (!open) setDeleteReport(null);
        }}
        onConfirm={() => {
          if (deleteReport) void remove(deleteReport.id);
        }}
      />
    </main>
  );
}

function RankPanel({ title, articles, onUseArticle }: { title: string; articles: TopicArticle[]; onUseArticle: (url: string) => void }) {
  return (
    <section className="rankPanel">
      <h3>{title}</h3>
      {articles.map((article) => (
        <button key={article.id} onClick={() => onUseArticle(article.url)}>
          <strong>{article.title}</strong>
          <span>公开搜索结果 · 指标未提供</span>
        </button>
      ))}
    </section>
  );
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '';
}
