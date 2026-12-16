/** Buttons, fields and choices. Every control is at least 44px tall; text is 16px. */

import {
  useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";
import { Link } from "../../app/router.tsx";
import { Icon, type IconName } from "./icons.tsx";

export const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-primary-on hover:bg-primary/90",
  secondary: "border border-line bg-card text-navy hover:bg-sunken",
  ghost: "text-navy hover:bg-sunken",
  danger: "bg-st-overdue text-white hover:bg-st-overdue/90",
};
const btn = (v: Variant, block: boolean, size: "md" | "lg") =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${size === "lg" ? "min-h-12 text-base" : "text-base"} ${block ? "w-full" : ""} ${VARIANT[v]} ${focusRing}`;

export function Button({
  variant = "secondary", block = false, size = "md", icon, className = "", children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean; size?: "md" | "lg"; icon?: IconName }) {
  return (
    <button type="button" {...rest} className={`${btn(variant, block, size)} ${className}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href, variant = "secondary", block = false, size = "md", icon, className = "", children,
}: { href: string; variant?: Variant; block?: boolean; size?: "md" | "lg"; icon?: IconName; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${btn(variant, block, size)} ${className}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}

export function IconButton({ icon, label, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={`inline-flex size-11 items-center justify-center rounded-xl text-navy hover:bg-sunken ${focusRing} ${className}`}>
      <Icon name={icon} size={22} />
    </button>
  );
}

// ── Fields ───────────────────────────────────────────────────────────────────

const control = `block min-h-12 w-full rounded-xl border border-line bg-card px-3.5 text-base text-ink placeholder:text-ink-3 aria-[invalid=true]:border-st-overdue ${focusRing}`;

function FieldShell({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-medium text-navy">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-ink-2">{hint}</p>}
      {error && <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-medium text-st-overdue"><Icon name="alert" size={16} />{error}</p>}
    </div>
  );
}

type Shell = { label: string; hint?: string; error?: string };

export function Input({ label, hint, error, id: given, ...rest }: Shell & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = given ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={`${control} py-2.5`} {...rest} />
    </FieldShell>
  );
}

export function DateInput(props: Shell & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <Input type="date" {...props} />;
}

export function MoneyInput({ label, hint, error, ...rest }: Shell & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-ink-2">$</span>
        <input id={id} inputMode="numeric" aria-invalid={!!error} className={`${control} py-2.5 pl-7`} {...rest} />
      </div>
    </FieldShell>
  );
}

export function Select({ label, hint, error, children, id: given, ...rest }: Shell & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const id = given ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select id={id} aria-invalid={!!error} className={`${control} py-2.5`} {...rest}>{children}</select>
    </FieldShell>
  );
}

export function Textarea({ label, hint, error, ...rest }: Shell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea id={id} aria-invalid={!!error} rows={3} className={`${control} py-3`} {...rest} />
    </FieldShell>
  );
}

export function SearchInput({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon name="search" size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      <input type="search" aria-label={label} placeholder={label} className={`${control} py-2.5 pl-11`} {...rest} />
    </div>
  );
}

// ── Choices ──────────────────────────────────────────────────────────────────

/** A filter chip. Pressed state is shown by fill + a check, not colour alone. */
export function Chip({ selected, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button" aria-pressed={selected} {...rest}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-base font-medium ${focusRing} ${selected ? "border-primary bg-primary text-primary-on" : "border-line bg-card text-navy hover:bg-sunken"}`}
    >
      {selected && <Icon name="check" size={16} />}
      {children}
    </button>
  );
}

/** A big tappable option for wizards (radio semantics). */
export function ChoiceCard({
  selected, title, description, icon, onSelect, name,
}: { selected: boolean; title: string; description?: string; icon?: IconName; onSelect: () => void; name: string }) {
  return (
    <label className={`flex min-h-16 cursor-pointer items-center gap-3.5 rounded-2xl border-2 bg-card p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${selected ? "border-primary bg-primary/5" : "border-line hover:bg-sunken"}`}>
      <input type="radio" name={name} checked={selected} onChange={onSelect} className="sr-only" />
      {icon && <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sunken text-navy"><Icon name={icon} size={22} /></span>}
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold text-navy">{title}</span>
        {description && <span className="mt-0.5 block text-base text-ink-2">{description}</span>}
      </span>
      <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-primary bg-primary text-primary-on" : "border-line"}`}>
        {selected && <Icon name="check" size={14} />}
      </span>
    </label>
  );
}

/** File picker with a separate camera button on phones. Files stay in the browser. */
export function FileDrop({ label, onFiles }: { label: string; onFiles: (files: File[]) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => list && onFiles([...list]);
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={`rounded-2xl border-2 border-dashed p-4 text-center ${over ? "border-primary bg-primary/5" : "border-line bg-card"}`}
    >
      <p className="text-base font-medium text-navy">{label}</p>
      <p className="mt-1 text-sm text-ink-2">PDF or photo. Drop it here, or choose one.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button icon="camera" onClick={() => camera.current?.click()}>Take photo</Button>
        <Button icon="upload" onClick={() => file.current?.click()}>Choose file</Button>
      </div>
      <input ref={file} type="file" accept="application/pdf,image/*" className="sr-only" tabIndex={-1} onChange={(e) => take(e.target.files)} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => take(e.target.files)} />
    </div>
  );
}
