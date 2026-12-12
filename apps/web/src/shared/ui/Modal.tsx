import { useEffect, useId, useRef, type ReactNode } from 'react';
import './Modal.css';

type ModalProps = {
  title: string;
  /** Called on Escape, the close button or a click on the backdrop. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * Accessible dialog: focus moves into it on open, Escape and the backdrop
 * close it, and the page behind is inert to clicks via the overlay.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Move focus into the dialog, unless a child (e.g. an autoFocus field)
    // already took it.
    const node = dialogRef.current;
    if (node && !node.contains(document.activeElement)) {
      node.focus();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal__header">
          <h3 className="modal__title" id={titleId}>
            {title}
          </h3>
          <button
            type="button"
            className="modal__close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}
