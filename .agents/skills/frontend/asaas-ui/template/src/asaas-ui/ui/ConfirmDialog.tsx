import type { ReactNode } from 'react';
import { kitText } from '../lib/i18n';
import { Button } from './Button';
import { FormError } from './Field';
import type { IconName } from './Icon';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  pending?: boolean;
  error?: unknown;
  /** 'danger' (default) for deleting or cancelling; 'primary' for a step forward such as approving. */
  tone?: 'danger' | 'primary';
  icon?: IconName;
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
  pending,
  error,
  tone = 'danger',
  icon,
}: ConfirmDialogProps) {
  const danger = tone === 'danger';
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button
            variant={danger ? 'danger' : 'primary'}
            icon={icon ?? (danger ? 'trash' : 'check')}
            onClick={onConfirm}
            loading={pending}
            loadingLabel={danger ? kitText('deleting') : undefined}
          >
            {confirmLabel ?? kitText('delete')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {kitText('cancel')}
          </Button>
        </>
      }
    >
      <div className="form">
        <p className="muted">{children}</p>
        <FormError error={error} />
      </div>
    </Modal>
  );
}
