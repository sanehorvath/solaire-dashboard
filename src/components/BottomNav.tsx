import { motion, AnimatePresence } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { MoreCircle, X } from '../icons';
import { classNames } from '../lib/format';

export interface BNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  count?: number;
}

export interface BNavSheetItem {
  key: string;
  label: string;
  icon: ReactNode;
  group?: string;
  count?: number;
}

export function BottomNav({ items, sheet, active, onSelect }: {
  items: BNavItem[];
  sheet?: BNavSheetItem[];
  active: string;
  onSelect: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);

  // group sheet items
  const groups: Record<string, BNavSheetItem[]> = {};
  (sheet || []).forEach((it) => {
    const g = it.group || 'Plus';
    (groups[g] ||= []).push(it);
  });

  const select = (k: string) => {
    onSelect(k);
    setOpen(false);
  };

  return (
    <>
      <nav className="bnav">
        {items.map((it) => (
          <button
            key={it.key}
            className={classNames('bnav-item', active === it.key && 'active')}
            onClick={() => select(it.key)}
          >
            <span className="bnav-icon">
              {it.icon}
              {it.count !== undefined && it.count > 0 && <span className="bnav-badge">{it.count > 9 ? '9+' : it.count}</span>}
            </span>
            <span className="bnav-label">{it.label}</span>
          </button>
        ))}
        {sheet && sheet.length > 0 && (
          <button
            className={classNames('bnav-item', sheet.some((s) => s.key === active) && 'active')}
            onClick={() => setOpen(true)}
          >
            <span className="bnav-icon"><MoreCircle /></span>
            <span className="bnav-label">Plus</span>
          </button>
        )}
      </nav>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="bnav-sheet-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="bnav-sheet"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.4 }}
              onDragEnd={(_, info) => { if (info.offset.y > 80) setOpen(false); }}
            >
              <div className="bnav-sheet-handle" />
              <div className="bnav-sheet-head">
                <div className="fs-md fw-600">Plus</div>
                <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setOpen(false)}>
                  <X />
                </button>
              </div>
              <div className="bnav-sheet-body">
                {Object.entries(groups).map(([g, list]) => (
                  <div key={g} className="bnav-sheet-group">
                    <div className="bnav-sheet-group-title">{g}</div>
                    <div className="bnav-sheet-grid">
                      {list.map((it) => (
                        <button
                          key={it.key}
                          className={classNames('bnav-sheet-item', active === it.key && 'active')}
                          onClick={() => select(it.key)}
                        >
                          <span className="bnav-sheet-icon">{it.icon}</span>
                          <span className="bnav-sheet-label">{it.label}</span>
                          {it.count !== undefined && it.count > 0 && (
                            <span className="bnav-sheet-count">{it.count}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
