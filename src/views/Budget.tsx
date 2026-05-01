import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Tag, PageMotion } from '../components/ui';
import { fmtMoney, classNames } from '../lib/format';
import { BUDGET_POSTES, loadInvoices } from '../lib/data';

export default function Budget() {
  const [tranche, setTranche] = useState<'T1' | 'T2' | 'T3'>('T1');
  const invoices = loadInvoices().filter((i) => !i.archived);

  const data = useMemo(() => {
    const postes = BUDGET_POSTES.filter((p) => p.tranche === tranche);
    const items = postes.map((p) => {
      const engaged = invoices.filter((i) => i.pid === p.id).reduce((s, i) => s + i.montant, 0);
      const pct = Math.min(100, Math.round((engaged / p.budget) * 100));
      return { ...p, engaged, remain: p.budget - engaged, pct };
    });
    const totalBudget = items.reduce((s, i) => s + i.budget, 0);
    const totalEngaged = items.reduce((s, i) => s + i.engaged, 0);
    return { items, totalBudget, totalEngaged };
  }, [tranche, invoices]);

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Budget</div>
          <div className="page-sub">Suivi par tranche et par poste</div>
        </div>
      </div>

      <div className="tabs">
        {(['T1', 'T2', 'T3'] as const).map((t) => (
          <div key={t} className={classNames('tab', tranche === t && 'active')} onClick={() => setTranche(t)}>
            Tranche {t}
          </div>
        ))}
      </div>

      <div className="kpi-row" style={{ marginBottom: 24 }}>
        <div className="kpi">
          <div className="kpi-label">Budget tranche {tranche}</div>
          <div className="kpi-value">{fmtMoney(data.totalBudget)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Engagé</div>
          <div className="kpi-value text-warning">{fmtMoney(data.totalEngaged)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Restant</div>
          <div className="kpi-value text-success">{fmtMoney(data.totalBudget - data.totalEngaged)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {data.items.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.03 }}
            >
              <div className="row" style={{ marginBottom: 6 }}>
                <div className="grow">
                  <div className="fs-sm fw-600">{item.label}</div>
                  <div className="fs-xs text-3">{item.categorie}</div>
                </div>
                <div className="row gap-3">
                  <span className="fs-sm tabular text-2">{fmtMoney(item.engaged)}</span>
                  <span className="fs-sm text-3">/</span>
                  <span className="fs-sm tabular fw-600">{fmtMoney(item.budget)}</span>
                  <Tag variant={item.pct > 90 ? 'danger' : item.pct > 70 ? 'warning' : 'success'}>
                    {item.pct}%
                  </Tag>
                </div>
              </div>
              <div className="progress">
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${item.pct}%` }}
                  transition={{ duration: 0.6, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  style={item.pct > 90 ? { background: 'var(--danger)' } : undefined}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </PageMotion>
  );
}
