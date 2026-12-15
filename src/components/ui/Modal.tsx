import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import './Modal.css';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}) => {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const heading = React.useId();
  useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;
    node.showModal();
    return () => node.close();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog ref={dialog} aria-labelledby={heading} className="modal-backdrop" onCancel={onClose} onClick={e=>{if(e.target === e.currentTarget) onClose();}}>
      <div
        className={`modal-container modal-${size}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id={heading} className="modal-title">{title}</h3>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </dialog>
  );
};
