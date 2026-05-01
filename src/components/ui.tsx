import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode, type DragEvent, type ChangeEvent } from 'react';
import { useTheme } from '../lib/theme';
import { Sun, Moon, X, Upload, FileText, Trash } from '../icons';
import { fmtFileSize, classNames } from '../lib/format';

/* ─── Logo ─────────────────────────────────────── */
/* Half-sun rising with radiating rays — matches the SOLAIRE brand identity */
export function SunMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{ flexShrink: 0, color: 'currentColor' }}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none">
        {/* Horizon line */}
        <line x1="6" y1="62" x2="94" y2="62" />
        {/* Half sun (top half) */}
        <path d="M 28,62 A 22,22 0 0,1 72,62" />
        {/* Rays radiating from the sun in fan pattern */}
        <line x1="50" y1="14" x2="50" y2="30" />        {/* straight up */}
        <line x1="38" y1="16" x2="42" y2="32" />
        <line x1="62" y1="16" x2="58" y2="32" />
        <line x1="26" y1="22" x2="34" y2="36" />
        <line x1="74" y1="22" x2="66" y2="36" />
        <line x1="16" y1="32" x2="28" y2="42" />
        <line x1="84" y1="32" x2="72" y2="42" />
        <line x1="10" y1="44" x2="22" y2="50" />
        <line x1="90" y1="44" x2="78" y2="50" />
      </g>
    </svg>
  );
}

/** Full brand lockup — SOLAIRE wordmark + sun + FRENCH SUN CARE */
export function LogoLockup({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const fontSize = size === 'lg' ? 38 : size === 'sm' ? 18 : 24;
  const sunSize  = size === 'lg' ? 52 : size === 'sm' ? 24 : 34;
  const subSize  = size === 'lg' ? 13 : size === 'sm' ? 9 : 11;
  return (
    <div className="logo-lockup" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'lg' ? 14 : 8 }}>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize,
            letterSpacing: '0.18em',
            color: 'var(--text-1)',
            lineHeight: 1,
          }}
        >SOLAIRE</span>
        <span style={{ color: 'var(--text-1)', display: 'inline-flex' }}>
          <SunMark size={sunSize} />
        </span>
      </div>
      <span
        style={{
          fontSize: subSize,
          letterSpacing: '0.32em',
          color: 'var(--text-2)',
          textTransform: 'uppercase',
          marginTop: 2,
        }}
      >French Sun Care</span>
    </div>
  );
}

export function Logo({ sub, withMark = true }: { sub?: string; withMark?: boolean }) {
  return (
    <div className="logo">
      {withMark && (
        <div className="logo-mark">
          <SunMark size={20} />
        </div>
      )}
      <div className="logo-text">
        <span className="logo-name">SOLAIRE</span>
        {sub && <span className="logo-sub">{sub}</span>}
      </div>
    </div>
  );
}

/* ─── Theme toggle (Sun/Moon SVG) ─────────────── */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <motion.button
      className="theme-toggle"
      onClick={toggle}
      whileTap={{ scale: 0.92 }}
      aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
      title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
          transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
          style={{ display: 'inline-flex' }}
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ─── KPI Card ────────────────────────────────── */
export function KPI({ label, value, icon, delta }: { label: string; value: ReactNode; icon?: ReactNode; delta?: { value: string; up?: boolean } }) {
  return (
    <motion.div
      className="kpi"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="kpi-label">
        {icon}
        <span>{label}</span>
      </div>
      <div className="kpi-value">{value}</div>
      {delta && (
        <div className={classNames('kpi-delta', delta.up ? 'up' : 'down')}>
          {delta.up ? '▲' : '▼'} {delta.value}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Tag ─────────────────────────────────────── */
export function Tag({ children, variant, dot }: { children: ReactNode; variant?: 'success' | 'warning' | 'danger' | 'info' | 'accent'; dot?: boolean }) {
  return (
    <span className={classNames('tag', variant && `tag-${variant}`, dot && 'tag-dot')}>
      {children}
    </span>
  );
}

/* ─── Avatar ──────────────────────────────────── */
export function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' | 'lg' }) {
  return <div className={classNames('avatar', size === 'sm' && 'avatar-sm', size === 'lg' && 'avatar-lg')}>{initials}</div>;
}

/* ─── Modal ───────────────────────────────────── */
export function Modal({ open, onClose, title, children, footer, maxWidth }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="modal"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={maxWidth ? { maxWidth } : undefined}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div className="modal-title">{title}</div>
              <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Fermer">
                <X />
              </button>
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── Drop Zone (drag-drop file upload) ──────── */
export interface DroppedFile { name: string; size: number; file: File; }
export function DropZone({ files, onFiles, onRemove, accept, hint, multiple = true }: {
  files: DroppedFile[];
  onFiles: (files: DroppedFile[]) => void;
  onRemove: (index: number) => void;
  accept?: string;
  hint?: string;
  multiple?: boolean;
}) {
  const [active, setActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    const arr: DroppedFile[] = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      arr.push({ name: f.name, size: f.size, file: f });
    }
    onFiles(arr);
  };

  return (
    <div>
      <motion.label
        className={classNames('dropzone', active && 'active')}
        onDragOver={(e: DragEvent<HTMLLabelElement>) => { e.preventDefault(); setActive(true); }}
        onDragLeave={() => setActive(false)}
        onDrop={(e: DragEvent<HTMLLabelElement>) => {
          e.preventDefault();
          setActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        whileHover={{ y: -1 }}
        transition={{ duration: 0.18 }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e: ChangeEvent<HTMLInputElement>) => handleFiles(e.target.files)}
        />
        <div className="dropzone-icon"><Upload /></div>
        <div className="dropzone-title">Glisser-déposer ou cliquer pour parcourir</div>
        <div className="dropzone-sub">{hint || 'PDF, image, doc — 10 MB max par fichier'}</div>
      </motion.label>
      {files.length > 0 && (
        <div className="dropzone-files">
          <AnimatePresence initial={false}>
            {files.map((f, i) => (
              <motion.div
                key={`${f.name}-${i}`}
                className="dropzone-file"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
              >
                <FileText style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <div className="dropzone-file-name truncate">{f.name}</div>
                <div className="dropzone-file-meta">{fmtFileSize(f.size)}</div>
                <button className="btn btn-icon btn-sm btn-ghost" onClick={() => onRemove(i)} aria-label="Retirer">
                  <Trash />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ─── Animated page wrapper ──────────────────── */
export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ─── Empty state ───────────────────────────── */
export function Empty({ icon, title, desc }: { icon: ReactNode; title: string; desc?: string }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <div className="empty-title">{title}</div>
      {desc && <div className="empty-desc">{desc}</div>}
    </div>
  );
}

/* ─── Stagger list helper ───────────────────── */
import type { Variants } from 'framer-motion';

export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};
export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] as any } },
};
