/** Toast with undo, and a confirm dialog. */

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons.tsx";
import { Button } from "./controls.tsx";

interface Toast { id: number; text: string; undo?: () => void }
const ToastContext = createContext<(text: string, undo?: () => void) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, undo });
    timer.current = setTimeout(() => setToast(null), 6000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4">
        {toast && (
          <div key={toast.id} className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-primary px-4 py-2 text-primary-on shadow-lg">
            <Icon name="checkCircle" size={20} />
            <p className="flex-1 py-2 text-base">{toast.text}</p>
            {toast.undo && (
              <button type="button" onClick={() => { toast.undo?.(); setToast(null); }} className="min-h-11 rounded-lg px-3 text-base font-semibold underline underline-offset-2">
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export function ConfirmDialog({
  open, title, children, confirmLabel, onConfirm, onCancel, danger = false,
}: { open: boolean; title: string; children?: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onCancel={onCancel} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-card p-0 text-ink backdrop:bg-black/40">
      <div className="p-5">
        <h2 className="text-lg font-semibold text-navy">{title}</h2>
        {children && <div className="mt-2 text-base text-ink-2">{children}</div>}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button onClick={onCancel}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </dialog>
  );
}
