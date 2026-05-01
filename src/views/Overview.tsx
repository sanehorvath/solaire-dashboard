import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { KPI, Tag, PageMotion, staggerParent, staggerChild } from '../components/ui';
import { Receipt, Wallet, TrendingUp, TrendingDown, Calendar as CalIcon, CheckSquare } from '../icons';
import { fmtMoney, fmtDate, classNames } from '../lib/format';
import { fetchTasks, fetchAppointments, fetchInvoices } from '../lib/db';
import type { Task, Appointment, Invoice, TaskStatut } from '../lib/types';

const taskTagVariant = (s: TaskStatut) =>
  s === 'complété' ? 'success' : s === 'en cours' ? 'info' : 'warning';

export default function Overview({ filter }: { filter?: { assignee?: string } }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [rdvs, setRdvs] = useState<Appointment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchTasks(), fetchAppointments(), fetchInvoices()])
      .then(([t, a, inv]) => {
        if (!alive) return;
        setTasks(filter?.assignee ? t.filter((x) => x.assignee === filter.assignee) : t);
        setRdvs(filter?.assignee ? a.filter((x) => x.assignee === filter.assignee) : a);
        setInvoices(inv);
      })
      .catch((e) => console.error(e));
    return () => { alive = false; };
  }, [filter?.assignee]);

  const cours  = invoices.filter((i) => i.statut === 'en cours').reduce((s, i) => s + i.montant, 0);
  const retard = invoices.filter((i) => i.statut === 'en retard').reduce((s, i) => s + i.montant, 0);
  const paye   = invoices.filter((i) => i.statut === 'payée').reduce((s, i) => s + i.montant, 0);
  const totalEngaged = invoices.reduce((s, i) => s + i.montant, 0);

  const recentTasks = tasks.slice(0, 5);
  const recentRdvs  = rdvs.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const recentInvoices = invoices.slice(0, 6);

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
        <motion.div variants={staggerChild}><KPI label="Payé total" icon={<TrendingUp />} value={fmtMoney(paye)} /></motion.div>
        <motion.div variants={staggerChild}><KPI label="Total engagé" icon={<Wallet />} value={fmtMoney(totalEngaged)} /></motion.div>
      </motion.div>

      <div className="ov-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Tâches récentes</div>
              <div className="card-sub">
                {recentTasks.length === 0 ? 'Aucune tâche' : `${recentTasks.length} en cours ou à venir`}
              </div>
            </div>
            <CheckSquare style={{ color: 'var(--text-3)' }} />
          </div>
          <div>
            {recentTasks.map((t) => (
              <div key={t.id} className="row-item">
                <div className="grow">
                  <div className="row-item-title truncate">{t.titre}</div>
                  <div className="row-item-sub">
                    {fmtDate(t.due)}{t.assignee ? ` · ${t.assignee.split('@')[0]}` : ''}
                  </div>
                </div>
                <Tag variant={taskTagVariant(t.statut)} dot>{t.statut}</Tag>
              </div>
            ))}
            {recentTasks.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                Aucune tâche pour l'instant
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Prochains RDV</div>
              <div className="card-sub">
                {recentRdvs.length === 0 ? 'Aucun RDV' : `${recentRdvs.length} programmé${recentRdvs.length > 1 ? 's' : ''}`}
              </div>
            </div>
            <CalIcon style={{ color: 'var(--text-3)' }} />
          </div>
          <div>
            {recentRdvs.map((a) => (
              <div key={a.id} className="row-item">
                <div className="grow">
                  <div className="row-item-title truncate">{a.titre}</div>
                  <div className="row-item-sub">{a.lieu}{a.heure ? ` · ${a.heure}` : ''}</div>
                </div>
                <Tag variant="accent">{fmtDate(a.date)}</Tag>
              </div>
            ))}
            {recentRdvs.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                Aucun RDV programmé
              </div>
            )}
          </div>
        </div>
      </div>

      {recentInvoices.length > 0 && (
        <div className="section">
          <div className="section-title">Factures récentes</div>
          <div className="list-cards">
            {recentInvoices.map((inv) => {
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
      )}
    </PageMotion>
  );
}
