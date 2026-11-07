import { Fragment, isValidElement, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface ConsoleOverlayProps {
  open: boolean;
  title?: ReactNode;
  onClose(): void;
  children?: ReactNode;
  footer?: ReactNode;
}
export interface ConsoleModalProps extends ConsoleOverlayProps { size?: string }
export function ConsoleModal({ open, title, onClose, children, footer, size = 'md' }: ConsoleModalProps) {
  const dimensions = size === 'full' ? 'max-w-none h-full max-h-none' : size === 'lg' ? 'max-w-3xl max-h-[85vh] sm:max-h-[80vh]' : 'max-w-xl max-h-[85vh] sm:max-h-[80vh]';
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); }
    };
    window.addEventListener('keydown', keyDown, true);
    return () => { window.removeEventListener('keydown', keyDown, true); document.body.style.overflow = previousOverflow; };
  }, [open, onClose]);
  return open ? createPortal(<Fragment>
    <div className="fixed inset-0 bg-[var(--scrim)] z-[60]" onClick={onClose} />
    <div className="fixed inset-0 z-[70] flex items-center justify-center pointer-events-none p-2 sm:p-3">
      <div role="dialog" aria-modal="true" className={`bg-card border border-border shadow-[var(--shadow-pop)] w-full ${dimensions} flex flex-col pointer-events-auto rounded`}>
        <div className="flex items-center border-b border-border px-4 py-3">
          <strong className="flex-1 font-serif font-normal text-[16px]">{title}</strong>
          <button type="button" aria-label="关闭" onClick={onClose} className="text-muted-foreground hover:text-foreground w-8 h-8 grid place-items-center">×</button>
        </div>
        <div className="min-h-0 overflow-auto p-4 flex-1">{children}</div>
        {footer && <div className="border-t border-border px-4 py-3 flex gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  </Fragment>, document.body) : null;
}

export interface ConsoleDrawerProps extends ConsoleOverlayProps { width?: number }
export function ConsoleDrawer({ open, title, onClose, children, footer, width = 520 }: ConsoleDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const keyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', keyDown);
    return () => window.removeEventListener('keydown', keyDown);
  }, [open, onClose]);
  return <Fragment>
    <div className={`fixed inset-0 bg-[var(--scrim)] z-40 transition-opacity ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
    <aside style={{ width: `min(100vw, ${width}px)` }} aria-hidden={!open} inert={!open} className={`fixed top-0 right-0 bottom-0 max-w-full bg-[var(--surface)] border-l border-[var(--rule)] z-50 flex flex-col transition-transform ${open ? 'translate-x-0' : 'translate-x-full pointer-events-none'}`}>
      <div className="flex items-center border-b border-[var(--rule)] px-4 py-3">
        <strong className="flex-1 font-serif font-normal text-[16px]">{title}</strong>
        <button type="button" aria-label="关闭" onClick={onClose} className="grid size-11 place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] sm:size-8">×</button>
      </div>
      <div className="overflow-auto p-4 flex-1">{children}</div>
      {footer && <div className="border-t border-[var(--rule)] px-4 py-3 flex gap-2 justify-end">{footer}</div>}
    </aside>
  </Fragment>;
}

export function ConsoleTooltip({ content, children }: { content?: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return isValidElement(children) ? <span className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    {children}
    {open && <span className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full bg-[var(--ink)] text-[var(--bg)] font-mono text-[10px] px-2 py-1 rounded whitespace-nowrap z-50 shadow-[var(--shadow-pop)]">{content}</span>}
  </span> : children;
}
