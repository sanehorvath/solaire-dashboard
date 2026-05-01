import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Tag, DropZone, PageMotion, type DroppedFile } from '../components/ui';
import { ViewToggle, type ViewMode } from '../components/ViewToggle';
import { Plus, Search as SearchIcon, FileText, Receipt, X, Trash } from '../icons';
import { fmtMoney, fmtDate, fmtFileSize, classNames } from '../lib/format';
import { BUDGET_POSTES } from '../lib/data';
import { fetchInvoices, upsertInvoice, archiveInvoice, fetchContacts } from '../lib/db';
import type { Invoice, InvoiceStatut, Contact } from '../lib/types';

const STATUTS: InvoiceStatut[] = ['en cours', 'en retard', 'payée'];

export default function InvoicesView() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [suppliers, setSuppliers] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<InvoiceStatut | 'all'>('all');
  const [mode, setMode] = useState<ViewMode>('list');
  const [detail, setDetail] = useState<Invoice | null>(null);

  // Form state
  const [files, setFiles] = useState<DroppedFile[]>([]);
  const [form, setForm] = useState({
    ref: '', sid: '', pid: '', montant: '', date: '', echeance: '', description: '', statut: 'en cours' as InvoiceStatut,
  });

  useEffect(() => {
    let alive = true;
    Promise.all([fetchInvoices(), fetchContacts('supplier')])
      .then(([inv, sup]) => { if (alive) { setInvoices(inv); setSuppliers(sup); setLoading(false); } })
      .catch((e) => { console.error(e); if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    return invoices.filter((i) => !i.archived).filter((i) => {
      if (filter !== 'all' && i.statut !== filter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        i.ref.toLowerCase().includes(q) ||
        i.fournisseur.toLowerCase().includes(q) ||
        i.poste.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, filter]);

  const totals = useMemo(() => {
    const cours = invoices.filter((i) => !i.archived && i.statut === 'en cours').reduce((s, i) => s + i.montant, 0);
    const retard = invoices.filter((i) => !i.archived && i.statut === 'en retard').reduce((s, i) => s + i.montant, 0);
    const paye = invoices.filter((i) => !i.archived && i.statut === 'payée').reduce((s, i) => s + i.montant, 0);
    return { cours, retard, paye };
  }, [invoices]);

  const supplierName = (sid: string) => suppliers.find((s) => s.id === sid)?.societe || sid;
  const posteName = (pid: string) => BUDGET_POSTES.find((b) => b.id === pid)?.label || pid;

  const reset = () => {
    setForm({ ref: '', sid: '', pid: '', montant: '', date: '', echeance: '', description: '', statut: 'en cours' });
    setFiles([]);
  };

  const submit = async () => {
    if (!form.ref || !form.sid || !form.pid || !form.montant) return;
    const f = files[0];
    const inv: Invoice = {
      id: '',
      ref: form.ref,
      sid: form.sid,
      fournisseur: supplierName(form.sid),
      pid: form.pid,
      poste: posteName(form.pid),
      montant: parseFloat(form.montant),
      date: form.date || new Date().toISOString().slice(0, 10),
      echeance: form.echeance || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      statut: form.statut,
      description: form.description,
      archived: false,
      fileName: f?.name,
      fileSize: f?.size,
    };
    try {
      const saved = await upsertInvoice(inv);
      setInvoices([saved, ...invoices]);
      setOpen(false);
      reset();
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la création de la facture.');
    }
  };

  const updateStatut = async (id: string, statut: InvoiceStatut) => {
    const inv = invoices.find((i) => i.id === id);
    if (!inv) return;
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, statut } : i)));
    try { await upsertInvoice({ ...inv, statut }); } catch (e) { console.error(e); }
  };

  const archive = async (id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id));
    try { await archiveInvoice(id); } catch (e) { console.error(e); }
  };

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Facturation</div>
          <div className="page-sub">{filtered.length} facture{filtered.length > 1 ? 's' : ''} · {fmtMoney(totals.cours + totals.retard)} en attente</div>
        </div>
        <div className="row gap-2">
          <ViewToggle mode={mode} onChange={setMode} />
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            <Plus /> <span>Nouvelle facture</span>
          </button>
        </div>
      </div>

      <div className="row gap-3" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="input-wrap" style={{ flex: 1, minWidth: 240, maxWidth: 360 }}>
          <span className="input-icon"><SearchIcon /></span>
          <input
            className="input"
            placeholder="Rechercher référence, fournisseur, poste…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {mode === 'list' && (
          <div className="row gap-1" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 6, padding: 3 }}>
            {(['all', ...STATUTS] as const).map((s) => (
              <button
                key={s}
                className={classNames('btn btn-sm', filter === s ? 'btn-primary' : 'btn-ghost')}
                onClick={() => setFilter(s as any)}
              >
                {s === 'all' ? 'Toutes' : s}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="card"><div className="empty"><div className="empty-desc">Chargement…</div></div></div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty" style={{ padding: '64px 24px' }}>
            <div className="empty-icon"><Receipt /></div>
            <div className="empty-title">Aucune facture</div>
            <div className="empty-desc">Glissez un PDF de facture ou cliquez sur "Nouvelle facture".</div>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setOpen(true)}>
              <Plus /> <span>Nouvelle facture</span>
            </button>
          </div>
        </div>
      ) : mode === 'list' ? (
        <div className="list-cards">
          <AnimatePresence initial={false}>
            {filtered.map((inv) => {
              const v = inv.statut === 'payée' ? 'success' : inv.statut === 'en cours' ? 'info' : 'danger';
              return (
                <motion.div
                  key={inv.id}
                  className="list-card"
                  onClick={() => setDetail(inv)}
                  layout
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="list-card-row">
                    <div className="list-card-title">
                      {inv.ref}
                      {inv.fileName && <FileText style={{ display: 'inline', width: 12, height: 12, marginLeft: 6, color: 'var(--text-3)', verticalAlign: '-1px' }} />}
                    </div>
                    <div className="list-card-amount">{fmtMoney(inv.montant)}</div>
                  </div>
                  <div className="list-card-meta">{inv.fournisseur}</div>
                  <div className="list-card-foot">
                    <span>Échéance {fmtDate(inv.echeance)}</span>
                    <Tag dot variant={v}>{inv.statut}</Tag>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="kanban">
          {STATUTS.map((stage) => {
            const items = invoices.filter((i) => !i.archived && i.statut === stage).filter((i) => {
              const q = search.trim().toLowerCase();
              if (!q) return true;
              return i.ref.toLowerCase().includes(q) || i.fournisseur.toLowerCase().includes(q) || i.poste.toLowerCase().includes(q);
            });
            const total = items.reduce((s, i) => s + i.montant, 0);
            return (
              <div key={stage} className="kanban-col">
                <div className="kanban-col-head">
                  <span>{stage}</span>
                  <span className="fs-xs tabular">{fmtMoney(total)}</span>
                </div>
                <AnimatePresence initial={false}>
                  {items.map((inv) => {
                    const v = inv.statut === 'payée' ? 'success' : inv.statut === 'en cours' ? 'info' : 'danger';
                    return (
                      <motion.div
                        key={inv.id}
                        className="kanban-card"
                        layout
                        initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        onClick={() => setDetail(inv)}
                      >
                        <div className="kanban-card-name">{inv.ref}</div>
                        <div className="kanban-card-meta truncate">{inv.fournisseur}</div>
                        <div className="row" style={{ marginTop: 8 }}>
                          <span className="fs-md fw-600 tabular">{fmtMoney(inv.montant)}</span>
                          <div className="grow" />
                          <Tag variant={v}>{fmtDate(inv.echeance)}</Tag>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {items.length === 0 && (
                  <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
                    Aucune facture
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.ref || ''}
        maxWidth={560}
        footer={
          detail ? (
            <>
              <button className="btn btn-danger" onClick={() => { archive(detail.id); setDetail(null); }}>
                <X /> <span>Archiver</span>
              </button>
              <div className="grow" />
              <button className="btn btn-primary" onClick={() => setDetail(null)}>Fermer</button>
            </>
          ) : null
        }
      >
        {detail && (
          <div className="col gap-4">
            <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
              <Tag dot variant={detail.statut === 'payée' ? 'success' : detail.statut === 'en cours' ? 'info' : 'danger'}>
                {detail.statut}
              </Tag>
              <Tag>Émise {fmtDate(detail.date)}</Tag>
              <Tag variant="accent">Échéance {fmtDate(detail.echeance)}</Tag>
            </div>
            <div className="kpi" style={{ padding: 18 }}>
              <div className="kpi-label">Montant</div>
              <div className="kpi-value tabular">{fmtMoney(detail.montant)}</div>
            </div>
            <div className="col gap-1">
              <div className="fs-xs uppercase fw-600 text-3">Fournisseur</div>
              <div className="fs-sm">{detail.fournisseur}</div>
            </div>
            <div className="col gap-1">
              <div className="fs-xs uppercase fw-600 text-3">Poste budgétaire</div>
              <div className="fs-sm">{detail.poste}</div>
            </div>
            {detail.description && (
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Description</div>
                <div className="fs-sm" style={{ color: 'var(--text-2)' }}>{detail.description}</div>
              </div>
            )}
            <div className="col gap-2">
              <div className="fs-xs uppercase fw-600 text-3">Document</div>
              {detail.fileName ? (
                <div className="row-item" style={{ background: 'var(--bg-elev2)', borderRadius: 8, marginTop: 4 }}>
                  <FileText style={{ color: 'var(--accent)' }} />
                  <div className="grow">
                    <div className="row-item-title">{detail.fileName}</div>
                    {detail.fileSize !== undefined && <div className="row-item-sub">{fmtFileSize(detail.fileSize)}</div>}
                  </div>
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      const next = invoices.map((i) => i.id === detail.id ? { ...i, fileName: undefined, fileSize: undefined } : i);
                      setInvoices(next);
                      setDetail({ ...detail, fileName: undefined, fileSize: undefined });
                    }}
                    title="Retirer le document"
                  >
                    <Trash />
                  </button>
                </div>
              ) : (
                <DropZone
                  files={[]}
                  onFiles={(f) => {
                    const file = f[0];
                    if (!file) return;
                    const next = invoices.map((i) => i.id === detail.id ? { ...i, fileName: file.name, fileSize: file.size } : i);
                    setInvoices(next);
                    setDetail({ ...detail, fileName: file.name, fileSize: file.size });
                  }}
                  onRemove={() => {}}
                  hint="Glissez le PDF ou l'image — 1 fichier"
                  accept=".pdf,image/*"
                  multiple={false}
                />
              )}
            </div>
            <div className="col gap-2">
              <div className="fs-xs uppercase fw-600 text-3">Changer le statut</div>
              <select
                className="select"
                value={detail.statut}
                onChange={(e) => {
                  const next = e.target.value as InvoiceStatut;
                  updateStatut(detail.id, next);
                  setDetail({ ...detail, statut: next });
                }}
              >
                {STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={open}
        onClose={() => { setOpen(false); reset(); }}
        title="Nouvelle facture"
        maxWidth={620}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => { setOpen(false); reset(); }}>Annuler</button>
            <button className="btn btn-primary" onClick={submit} disabled={!form.ref || !form.sid || !form.pid || !form.montant}>
              Enregistrer la facture
            </button>
          </>
        }
      >
        <div className="col gap-4">
          <div className="field">
            <label className="field-label">Document de la facture</label>
            <DropZone
              files={files}
              onFiles={(f) => setFiles(f.slice(0, 1))}
              onRemove={() => setFiles([])}
              hint="Glissez le PDF ou l'image ici · 1 fichier"
              accept=".pdf,image/*"
              multiple={false}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label">Référence <span className="req">*</span></label>
              <input className="input" placeholder="FAC-2025-007" value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Montant € <span className="req">*</span></label>
              <input className="input tabular" type="number" placeholder="0" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label">Fournisseur <span className="req">*</span></label>
              <select className="select" value={form.sid} onChange={(e) => setForm({ ...form, sid: e.target.value })}>
                <option value="">— Sélectionner —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.societe}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Poste budgétaire <span className="req">*</span></label>
              <select className="select" value={form.pid} onChange={(e) => setForm({ ...form, pid: e.target.value })}>
                <option value="">— Sélectionner —</option>
                {BUDGET_POSTES.map((b) => <option key={b.id} value={b.id}>{b.tranche} · {b.label}</option>)}
              </select>
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label">Date</label>
              <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Échéance</label>
              <input className="input" type="date" value={form.echeance} onChange={(e) => setForm({ ...form, echeance: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Description</label>
            <textarea className="textarea" placeholder="Détail de la prestation, livrable concerné…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="field">
            <label className="field-label">Statut</label>
            <select className="select" value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value as InvoiceStatut })}>
              {STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {files[0] && (
            <div className="row-item" style={{ background: 'var(--accent-soft)', borderRadius: 'var(--r-sm)' }}>
              <FileText style={{ color: 'var(--accent)' }} />
              <div className="grow">
                <div className="row-item-title">{files[0].name}</div>
                <div className="row-item-sub">{fmtFileSize(files[0].size)}</div>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </PageMotion>
  );
}
