import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@licoreria/ui-primitives/icon';

/** Keep in step with --overlay-out in globals.css. */
const EXIT_MS = 220;

interface OverlayProps {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

const openDialog = (dialog: HTMLDialogElement | null) => {
  if (!dialog || dialog.open) return;
  // jsdom has no showModal.
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  dialog.querySelector<HTMLElement>('.overlay-body :is(input, select)')?.focus();
};

/** Native dialog: the browser gives focus trap, Escape and the backdrop. Stays mounted while it animates out. */
const createOverlay = (className: string) => {
  const Overlay = ({ open, title, closeLabel, onClose, children }: OverlayProps) => {
    const [mounted, setMounted] = useState(open);
    const dialog = useRef<HTMLDialogElement>(null);
    const last = useRef({ title, children });
    const visible = open || mounted;

    useEffect(() => {
      if (open) last.current = { title, children };
    });
    useEffect(() => {
      if (open) {
        setMounted(true);
        openDialog(dialog.current);
        return undefined;
      }
      const timer = setTimeout(() => setMounted(false), EXIT_MS);
      return () => clearTimeout(timer);
    }, [open]);

    if (!visible) return null;
    const content = open ? { title, children } : last.current;
    return (
      <dialog
        ref={dialog}
        aria-label={content.title}
        className={open ? `overlay ${className}` : `overlay ${className} overlay-closing`}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="overlay-panel">
          <header className="overlay-header">
            <h2>{content.title}</h2>
            <button type="button" className="overlay-close" aria-label={closeLabel} onClick={onClose}>
              <Icon name="close" />
            </button>
          </header>
          <div className="overlay-body">{content.children}</div>
        </div>
      </dialog>
    );
  };
  return Overlay;
};

/** Centered window. */
export const Modal = createOverlay('modal');
/** Panel that slides in from the right edge. */
export const Drawer = createOverlay('drawer');
