import { motion } from 'framer-motion';
import { KPI, Tag, PageMotion, staggerParent, staggerChild } from '../components/ui';
import { Receipt, Wallet, TrendingUp, TrendingDown, Calendar as CalIcon, CheckSquare } from '../icons';
import { fmtMoney, fmtDate, classNames } from '../lib/format';
import { TASKS, APPOINTMENTS, BUDGET_POSTES, loadInvoices } from '../lib/data';
import type { TaskStatut } from '../lib/types';

const taskTagVariant = (s: TaskStatut) =>
  s === 'complété' ? 'success' : s === 'en cours' ? 'info' : 'warning';

export default function Overview({ filter }: { filter?: { assignee?: string } }) {
  const invoices = loadInvoices().filter((i) => !i.archived);
  const cours  = invoices.filter((i) => i.statut === 'en cours').reduce((s, i) => s + i.montant, 0);
  const retard = invoices.filter((i) => i.statut === 'en retard').reduce((s, i) => s + i.montant, 0);
  const paye   = invoices.filter((i) => i.statut === 'payée').reduce((s, i) => s + i.montant, 0);

  const T1 = BUDGET_POSTES.filter((p) => p.tranche === 'T1');
  const T1bud = T1.reduce((s, p) => s + p.budget, 0);
  const engaged = invoices.reduce((acc, inv) => {
    const p = T1.find((b) => b.id === inv.pid);
    if (p) acc += inv.montant;
    return acc;
  }, 0);
  const t1remain = T1bud - engaged;

  const tasks = (filter?.assignee ? TASKS.filter((t) => t.assignee === filter.assignee) : TASKS).slice(0, 5);
  const rdvs  = (filter?.assignee ? APPOINTMENTS.filter((a) => a.assignee === filter.assignee) : APPOINTMENTS)
    .slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Vue d'ensemble</div>
          <div className="page-sub" style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: 14 }}>
            Pilotage financier et opérationnel — temps réel
          </div>
        </div>
      </div>

      <motion.div className="kpi-row" variants={staggerParent} initial="hidden" animate="show">
        <motion.div variants={staggerChild}><KPI label="En cours" icon={<Receipt />} value={fmtMoney(cours)} /></motion.div>
        <motion.div variants={staggerChild}><KPI label="En retard" icon={<TrendingDown />} value={fmtMoney(retard)} delta={retard > 0 ? { value: 'À relancer', up: false } : undefined} /></motion.div>
        <motion.div variants={staggerChild}><KPI label="Payé total" icon={<TrendingUp />} value={fmtMoney(paye)} delta={{ value: 'Sur Q1', up: true }} /></motion.div>
        <motion.div variants={staggerChild}><KPI label="Budget T1 restant" icon={<Wallet />} value={fmtMoney(t1remain)} /></motion.div>
      </motion.div>

      <div className="ov-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Tâches récentes</div>
              <div className="card-sub">{tasks.length} en cours ou à venir</div>
            </div>
            <CheckSquare style={{ color: 'var(--text-3)' }} />
          </div>
          <div>
            {tasks.map((t) => (
              <div key={t.id} className="row-item">
                <div className="grow">
                  <div className="row-item-title truncate">{t.titre}</div>
                  <div className="row-item-sub">{fmtDate(t.due)} · {t.assignee.split('@')[0]}</div>
                </div>
                <Tag variant={taskTagVariant(t.statut)} dot>{t.statut}</Tag>
              </div>
            ))}
            {tasks.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                Aucune tâche
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Prochains RDV</div>
              <div className="card-sub">{rdvs.length} programmé{rdvs.length > 1 ? 's' : ''}</div>
            </div>
            <CalIcon style={{ color: 'var(--text-3)' }} />
          </div>
          <div>
            {rdvs.map((a) => (
              <div key={a.id} className="row-item">
                <div className="grow">
                  <div className="row-item-title truncate">{a.titre}</div>
                  <div className="row-item-sub">{a.lieu} · {a.heure}</div>
                </div>
                <Tag variant="accent">{fmtDate(a.date)}</Tag>
              </div>
            ))}
            {rdvs.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                Aucun RDV programmé
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-title">Factures récentes</div>
        <div className="list-cards">
          {invoices.slice(0, 6).map((inv) => {
            const v = inv.statut === 'payée' ? 'success' : inv.statut === 'en cours' ? 'info' : 'danger';
            return (
              <div key={inv.id} className="list-card">
                <div className="list-card-row">
                  <div className="list-card-title">{inv.ref}</div>
                  <div className="list-card-amount tabular">{fmtMoney(inv.montant)}</div>
                </div>
                <div className={classNames('list-card-meta')}>{inv.fournisseur}</div>
                <div className="list-card-foot">
                  <span>Échéance {fmtDate(inv.echeance)}</span>
                  <Tag variant={v} dot>{inv.statut}</Tag>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PageMotion>
  );
}
