import { motion } from 'framer-motion';
import { type ReactNode } from 'react';
import { Logo, Avatar, ThemeToggle } from './ui';
import { LogOut } from '../icons';
import { logout } from '../lib/auth';
import { navigate } from '../lib/router';
import type { User } from '../lib/types';
import { classNames } from '../lib/format';

export interface NavItem {
  key: string;
  label: string;
  icon: ReactNode;
  count?: number;
}
export interface NavGroup { title: string; items: NavItem[]; }

/* ─── Sidebar ───────────────────────────────── */
export function Sidebar({ user, groups, active, onSelect }: {
  user: User;
  groups: NavGroup[];
  active: string;
  onSelect: (key: string) => void;
}) {
  return (
    <aside className="sb">
      <div className="sb-head">
        <Logo sub={user.role === 'founder' ? 'Founder' : 'Commercial'} />
      </div>
      <nav className="sb-nav">
        {groups.map((g, gi) => (
          <div key={gi}>
            <div className="sb-group">{g.title}</div>
            {g.items.map((item) => (
              <motion.div
                key={item.key}
                className={classNames('sb-item', active === item.key && 'active')}
                onClick={() => onSelect(item.key)}
                whileTap={{ scale: 0.98 }}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.count !== undefined && <span className="sb-item-count">{item.count}</span>}
              </motion.div>
            ))}
          </div>
        ))}
      </nav>
      <div className="sb-foot">
        <div className="sb-user">
          <Avatar initials={user.initials} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="sb-user-name truncate">{user.name}</div>
            <div className="sb-user-role">{user.role}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

/* ─── Topbar ────────────────────────────────── */
export function Topbar({ title, right }: { title: string; right?: ReactNode }) {
  const onLogout = () => {
    logout();
    navigate('/');
  };
  return (
    <div className="tb">
      <div className="tb-title">{title}</div>
      <div className="tb-right">
        {right}
        <ThemeToggle />
        <button className="btn btn-ghost btn-sm" onClick={onLogout} title="Déconnexion">
          <LogOut /> <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );
}
