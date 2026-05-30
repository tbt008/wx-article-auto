import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Message, Select, Switch } from '@arco-design/web-react';
import { Bell, CheckCircle2, Edit3, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import {
  getAnnouncementSettings,
  saveAnnouncementSettings,
  type AnnouncementSettings,
  type AnnouncementType,
  type SystemAnnouncement,
} from '../api';

const READ_STORAGE_KEY = 'system-announcements-read-keys';
const typeOptions: Array<{ value: AnnouncementType; label: string }> = [
  { value: 'default', label: '普通' },
  { value: 'ongoing', label: '进行中' },
  { value: 'success', label: '成功' },
  { value: 'warning', label: '提醒' },
  { value: 'error', label: '故障' },
];
const Option = Select.Option;

type AnnouncementForm = {
  id?: string;
  content: string;
  publishDate: string;
  type: AnnouncementType;
  extra: string;
};

export function AnnouncementsPage() {
  const [enabled, setEnabled] = useState(true);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [form, setForm] = useState<AnnouncementForm>(() => emptyForm());
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void loadSettings();
  }, []);

  useEffect(() => {
    markAnnouncementsRead(announcements);
  }, [announcements]);

  const sortedAnnouncements = useMemo(() => sortAnnouncements(announcements), [announcements]);

  async function loadSettings() {
    setLoading(true);
    setMessage('');
    try {
      const settings = await getAnnouncementSettings();
      setEnabled(settings.enabled);
      setAnnouncements(settings.announcements || []);
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '公告配置加载失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setLoading(false);
    }
  }

  function startCreate() {
    setEditingId('');
    setForm(emptyForm());
  }

  function startEdit(item: SystemAnnouncement) {
    setEditingId(getAnnouncementReadKey(item));
    setForm({
      id: item.id,
      content: item.content,
      publishDate: toLocalDateInputValue(item.publishDate),
      type: item.type || 'default',
      extra: item.extra || '',
    });
  }

  function applyForm() {
    const content = form.content.trim();
    if (!content) {
      setMessage('请输入公告内容');
      Message.warning('请输入公告内容');
      return;
    }
    const publishDate = fromLocalDateInputValue(form.publishDate);
    if (!publishDate) {
      setMessage('请选择有效发布时间');
      Message.warning('请选择有效发布时间');
      return;
    }
    const nextItem: SystemAnnouncement = {
      id: form.id,
      content,
      publishDate,
      type: form.type,
      extra: form.extra.trim(),
    };
    setAnnouncements((prev) => {
      if (!editingId) return sortAnnouncements([nextItem, ...prev]);
      return sortAnnouncements(prev.map((item) => (getAnnouncementReadKey(item) === editingId ? nextItem : item)));
    });
    setForm(emptyForm());
    setEditingId('');
    setMessage('');
  }

  function removeItem(item: SystemAnnouncement) {
    setAnnouncements((prev) => prev.filter((row) => getAnnouncementReadKey(row) !== getAnnouncementReadKey(item)));
  }

  async function saveSettings() {
    setSaving(true);
    setMessage('');
    try {
      const saved = await saveAnnouncementSettings({ enabled, announcements: sortedAnnouncements });
      setEnabled(saved.enabled);
      setAnnouncements(saved.announcements || []);
      markAnnouncementsRead(saved.announcements || []);
      setMessage('系统公告已保存');
      Message.success('系统公告已保存');
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : '公告保存失败';
      setMessage(nextMessage);
      Message.error(nextMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="announcementsPage">
      <div className="announcementToolbar">
        <div>
          <span className="sectionEyebrow">系统通知</span>
          <h2>系统公告</h2>
          <p>维护面向所有用户展示的工作台公告，最新公告会优先展示。</p>
        </div>
        <div className="announcementToolbarActions">
          <label className="announcementSwitch">
            <Switch checked={enabled} onChange={setEnabled} />
            <span>{enabled ? '已启用' : '已停用'}</span>
          </label>
          <Button className="secondaryButton" htmlType="button" onClick={startCreate}>
            <Plus size={16} />新公告
          </Button>
          <Button className="primaryAction" htmlType="button" onClick={saveSettings} disabled={saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}保存
          </Button>
        </div>
      </div>

      {message && <div className="inlineNotice">{message}</div>}

      <div className="announcementEditor">
        <div className="fieldGroup">
          <label>公告类型</label>
          <Select value={form.type} onChange={(value) => setForm((prev) => ({ ...prev, type: value as AnnouncementType }))}>
            {typeOptions.map((option) => <Option key={option.value} value={option.value}>{option.label}</Option>)}
          </Select>
        </div>
        <div className="fieldGroup">
          <label>发布时间</label>
          <Input type="datetime-local" value={form.publishDate} onChange={(value) => setForm((prev) => ({ ...prev, publishDate: value }))} />
        </div>
        <div className="fieldGroup announcementContentField">
          <label>公告内容</label>
          <Input.TextArea value={form.content} onChange={(value) => setForm((prev) => ({ ...prev, content: value }))} placeholder="请输入公告内容" />
        </div>
        <div className="fieldGroup announcementContentField">
          <label>补充说明</label>
          <Input value={form.extra} onChange={(value) => setForm((prev) => ({ ...prev, extra: value }))} placeholder="可选" />
        </div>
        <div className="announcementFormActions">
          <Button className="secondaryButton" htmlType="button" onClick={applyForm}>
            <CheckCircle2 size={16} />{editingId ? '更新公告' : '加入列表'}
          </Button>
          {editingId && (
            <Button className="ghostButton" htmlType="button" onClick={startCreate}>
              <X size={16} />取消编辑
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="emptyPanel"><Loader2 size={20} className="spin" />公告加载中</div>
      ) : sortedAnnouncements.length === 0 ? (
        <div className="emptyPanel"><Bell size={22} />暂无系统公告</div>
      ) : (
        <div className="announcementList">
          {sortedAnnouncements.map((item) => (
            <article className="announcementCard" key={getAnnouncementReadKey(item)}>
              <div>
                <span className={`announcementTypeTag ${item.type || 'default'}`}>{typeLabel(item.type)}</span>
                <time>{formatAnnouncementDate(item.publishDate)}</time>
              </div>
              <p>{item.content}</p>
              {item.extra && <small>{item.extra}</small>}
              <div className="announcementCardActions">
                <Button htmlType="button" onClick={() => startEdit(item)}><Edit3 size={15} />编辑</Button>
                <Button htmlType="button" status="danger" onClick={() => removeItem(item)}><Trash2 size={15} />删除</Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function getAnnouncementReadKey(item: SystemAnnouncement) {
  if (item.id) return `id:${item.id}`;
  return `hash:${hashString([item.publishDate, item.content, item.extra || '', item.type || 'default'].join('|'))}`;
}

export function getUnreadAnnouncementCount(announcements: SystemAnnouncement[]) {
  const readKeys = readStoredKeys();
  return announcements.filter((item) => !readKeys.includes(getAnnouncementReadKey(item))).length;
}

export function markAnnouncementsRead(announcements: SystemAnnouncement[]) {
  if (typeof window === 'undefined' || announcements.length === 0) return;
  const merged = new Set([...readStoredKeys(), ...announcements.map(getAnnouncementReadKey)]);
  window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...merged].slice(-200)));
}

function readStoredKeys() {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(READ_STORAGE_KEY) || '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

function emptyForm(): AnnouncementForm {
  return {
    content: '',
    publishDate: toLocalDateInputValue(new Date().toISOString()),
    type: 'default',
    extra: '',
  };
}

function sortAnnouncements(rows: SystemAnnouncement[]) {
  return [...rows].sort((left, right) => new Date(right.publishDate).getTime() - new Date(left.publishDate).getTime());
}

function toLocalDateInputValue(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function fromLocalDateInputValue(value: string) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function typeLabel(type?: string) {
  return typeOptions.find((option) => option.value === type)?.label || '普通';
}

function formatAnnouncementDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function hashString(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) - hash + input.charCodeAt(index)) | 0;
  }
  return hash.toString(36);
}
