'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Extra classes for the panel, e.g. a max width. */
  className?: string;
  /** Hide the visible heading but keep it as the accessible name. */
  hideTitle?: boolean;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal: labelled by its title, closes on Escape or the close
 * button, keeps Tab inside the panel and returns focus to where it came from.
 */
export function Dialog({ title, onClose, children, className = 'max-w-sm', hideTitle = false }: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // Held in a ref so a parent re-render (typing in a field inside the dialog)
  // does not re-run the focus effect below.
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-900/60"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`bg-white rounded-2xl w-full p-6 shadow-2xl relative outline-none max-h-[90vh] overflow-y-auto ${className}`}
      >
        <h2 id={titleId} className={hideTitle ? 'sr-only' : 'text-xl font-bold text-stone-900 mb-4 pr-10'}>
          {title}
        </h2>
        {children}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-2 rounded-full text-stone-500 hover:text-stone-800 hover:bg-stone-100"
          aria-label="Close"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
