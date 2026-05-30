import * as AlertDialog from '@radix-ui/react-alert-dialog';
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
    <AlertDialog.Root open={open} onOpenChange={(nextOpen) => {
      if (!loading) onOpenChange(nextOpen);
    }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="confirmDialogOverlay" />
        <AlertDialog.Content className="confirmDialogContent">
          <div className="confirmDialogIcon" aria-hidden="true">
            <AlertTriangle size={22} />
          </div>
          <div className="confirmDialogBody">
            <AlertDialog.Title className="confirmDialogTitle">{title}</AlertDialog.Title>
            <AlertDialog.Description className="confirmDialogDescription">{description}</AlertDialog.Description>
          </div>
          <div className="confirmDialogActions">
            <AlertDialog.Cancel asChild>
              <button type="button" className="confirmDialogCancel" disabled={loading}>{cancelText}</button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button type="button" className="confirmDialogConfirm" disabled={loading} onClick={onConfirm}>
                {loading ? '删除中...' : confirmText}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
