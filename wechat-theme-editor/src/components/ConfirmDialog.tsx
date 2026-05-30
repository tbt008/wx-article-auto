import { Button, Modal, Space } from '@arco-design/web-react';
import { AlertTriangle } from 'lucide-react';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText = '删除',
  cancelText = '取消',
  loading = false,
  onOpenChange,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={open}
      title={null}
      footer={null}
      maskClosable={!loading}
      escToExit={!loading}
      className="confirmDialogContent"
      onCancel={() => {
        if (!loading) onOpenChange(false);
      }}
    >
      <div className="confirmDialogIcon" aria-hidden="true">
        <AlertTriangle size={22} />
      </div>
      <div className="confirmDialogBody">
        <h2 className="confirmDialogTitle">{title}</h2>
        <p className="confirmDialogDescription">{description}</p>
      </div>
      <Space className="confirmDialogActions">
        <Button type="secondary" disabled={loading} onClick={() => onOpenChange(false)}>{cancelText}</Button>
        <Button type="primary" status="danger" loading={loading} onClick={onConfirm}>
          {loading ? '删除中...' : confirmText}
        </Button>
      </Space>
    </Modal>
  );
}
