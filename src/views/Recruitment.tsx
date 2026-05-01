import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Tag, PageMotion, Avatar } from '../components/ui';
import { ViewToggle, type ViewMode } from '../components/ViewToggle';
import { Search as SearchIcon, MapPin, Globe, FileText } from '../icons';
import { fmtDate } from '../lib/format';
import { fetchCandidates, upsertCandidate, deleteCandidate } from '../lib/db';
import type { Candidate, CandidateStage } from '../lib/types';

const STAGES: { key: CandidateStage; label: string }[] = [
  { key: 'nouveau',     label: 'Nouveau' },
  { key: 'a_contacter', label: 'À contacter' },
  { key: 'entretien',   label: 'Entretien' },
  { key: 'embauche',    label: 'Embauché' },
  { key: 'refuse',      label: 'Refusé' },
];


export default function Recruitment() {
  const [list, setList] = useState<Candidate[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>('kanban');

  useEffect(() => {
    let alive = true;
    fetchCandidates()
      .then((rows) => { if (alive) setList(rows); })
      .catch((e) => console.error(e));
    return () => { alive = false; };
  }, []);

  const initials = (n: string) => n.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter((c) =>
      c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.zones.join(' ').toLowerCase().includes(q)
    );
  }, [list, search]);

  const byStage = useMemo(() => {
    const m: Record<CandidateStage, Candidate[]> = {
      nouveau: [], a_contacter: [], entretien: [], embauche: [], refuse: [],
    };
    list
      .filter((c) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.zones.join(' ').toLowerCase().includes(q);
      })
      .forEach((c) => m[c.stage].push(c));
    return m;
  }, [list, search]);

  const move = async (id: string, stage: CandidateStage) => {
    const c = list.find((x) => x.id === id);
    if (!c) return;
    const next: Candidate = { ...c, stage };
    setList((prev) => prev.map((x) => (x.id === id ? next : x)));
    setSelected((s) => (s && s.id === id ? next : s));
    try { await upsertCandidate(next); } catch (e) { console.error(e); }
  };

  const removeCandidate = async (id: string) => {
    try {
      await deleteCandidate(id);
      setList((prev) => prev.filter((c) => c.id !== id));
      setSelected(null);
    } catch (e) { console.error(e); }
  };

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Recrutement commercial</div>
          <div className="page-sub">{list.length} candidats au total · pipeline en {STAGES.length} étapes</div>
        </div>
        <div className="row gap-2">
          <ViewToggle mode={mode} onChange={setMode} />
          <a className="btn" href="#/recrutement" target="_blank" rel="noreferrer">
            <Globe /> <span>Formulaire public</span>
          </a>
        </div>
      </div>

      <div className="row gap-3" style={{ marginBottom: 20 }}>
        <div className="input-wrap" style={{ flex: 1, maxWidth: 360 }}>
          <span className="input-icon"><SearchIcon /></span>
          <input className="input" placeholder="Rechercher candidat, email, zone…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {mode === 'kanban' ? (
        <div className="kanban">
          {STAGES.map((stage) => (
            <div
              key={stage.key}
              className="kanban-col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId) move(dragId, stage.key);
                setDragId(null);
              }}
            >
              <div className="kanban-col-head">
                <span>{stage.label}</span>
                <span className="sb-item-count">{byStage[stage.key].length}</span>
              </div>

              <AnimatePresence initial={false}>
                {byStage[stage.key].map((c) => (
                  <motion.div
                    key={c.id}
                    className="kanban-card"
                    layout
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    draggable
                    onDragStart={() => setDragId(c.id)}
                    onDragEnd={() => setDragId(null)}
                    whileHover={{ y: -1 }}
                    onClick={() => setSelected(c)}
                  >
                    <div className="kanban-card-name">{c.name}</div>
                    <div className="kanban-card-meta truncate">
                      <MapPin style={{ display: 'inline', width: 11, height: 11, marginRight: 3, verticalAlign: '-1px' }} />
                      {c.zones.join(', ') || '—'}
                    </div>
                    <div className="row gap-2" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                      <Tag variant="accent">{c.source}</Tag>
                      {c.fileName && <Tag><FileText style={{ width: 10, height: 10 }} /> CV</Tag>}
                    </div>
                    <div className="fs-xs text-3" style={{ marginTop: 8 }}>{fmtDate(c.createdAt)}</div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {byStage[stage.key].length === 0 && (
                <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
                  Aucun candidat
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          {filtered.length === 0 ? (
            <div className="empty" style={{ padding: '48px 24px' }}>
              <div className="empty-title">Aucun candidat</div>
              <div className="empty-desc">Les candidatures du formulaire public apparaîtront ici.</div>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Candidat</th><th>Source</th><th>Zones</th><th>Réseau</th><th>Reçu le</th><th>Étape</th></tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(c)}>
                    <td>
                      <div className="row gap-3">
                        <Avatar size="sm" initials={initials(c.name)} />
                        <div>
                          <div className="fw-600">{c.name}</div>
                          <div className="fs-xs text-3">{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><Tag variant="accent">{c.source}</Tag></td>
                    <td className="text-2 fs-sm truncate" style={{ maxWidth: 220 }}>{c.zones.join(', ') || '—'}</td>
                    <td className="text-2 fs-sm">{c.reseau || '—'}</td>
                    <td className="text-2 fs-sm">{fmtDate(c.createdAt)}</td>
                    <td>
                      <select
                        className="select"
                        style={{ height: 28, fontSize: 12, padding: '0 24px 0 8px', minWidth: 130 }}
                        value={c.stage}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => move(c.id, e.target.value as CandidateStage)}
                      >
                        {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        maxWidth={560}
        footer={
          <>
            <button
              className="btn btn-danger btn-sm"
              onClick={() => selected && removeCandidate(selected.id)}
              title="Supprimer le candidat"
            >Supprimer</button>
            <div className="grow" />
            <select
              className="select"
              style={{ width: 180 }}
              value={selected?.stage || 'nouveau'}
              onChange={(e) => selected && move(selected.id, e.target.value as CandidateStage)}
            >
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <button className="btn btn-primary" onClick={() => setSelected(null)}>Fermer</button>
          </>
        }
      >
        {selected && (
          <div className="col gap-4">
            <div className="row gap-3" style={{ flexWrap: 'wrap' }}>
              <Tag variant="accent">{selected.source}</Tag>
              <Tag>Réseau · {selected.reseau || '—'}</Tag>
              <Tag>Dispo · {selected.dispo || '—'}</Tag>
              <Tag variant={selected.commission === 'Oui' ? 'success' : selected.commission === 'Non' ? 'danger' : 'warning'}>
                Commission · {selected.commission || '—'}
              </Tag>
            </div>

            <div className="col gap-2">
              <div className="fs-xs uppercase fw-600 text-3">Contact</div>
              <div className="fs-sm">{selected.email}</div>
              <div className="fs-sm text-2">{selected.whatsapp}</div>
            </div>

            <div className="col gap-2">
              <div className="fs-xs uppercase fw-600 text-3">Zones ciblées</div>
              <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
                {selected.zones.length > 0 ? selected.zones.map((z) => (
                  <Tag key={z}><MapPin style={{ width: 11, height: 11 }} /> {z}</Tag>
                )) : <span className="fs-sm text-3">—</span>}
              </div>
            </div>

            <div className="col gap-2">
              <div className="fs-xs uppercase fw-600 text-3">Présentation</div>
              <div className="fs-sm" style={{ lineHeight: 1.65, color: 'var(--text-2)' }}>{selected.message || '—'}</div>
            </div>

            {selected.fileName && (
              <div className="col gap-2">
                <div className="fs-xs uppercase fw-600 text-3">Pièce jointe</div>
                <div className="row-item" style={{ background: 'var(--bg-elev2)', borderRadius: 6 }}>
                  <FileText style={{ color: 'var(--accent)' }} />
                  <div className="grow">
                    <div className="row-item-title">{selected.fileName}</div>
                  </div>
                  <button className="btn btn-sm">Télécharger</button>
                </div>
              </div>
            )}

            <div className="fs-xs text-3">Reçue le {fmtDate(selected.createdAt)}</div>
          </div>
        )}
      </Modal>
    </PageMotion>
  );
}
