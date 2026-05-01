import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Tag, PageMotion, Avatar, Empty, Modal } from '../components/ui';
import { ViewToggle, type ViewMode } from '../components/ViewToggle';
import {
  Search as SearchIcon, MapPin, Phone, Mail, Building, Inbox,
  Edit, Plus, Trash, WhatsApp as WhatsAppIcon,
} from '../icons';
import { fmtDate, fmtMoney, classNames } from '../lib/format';
import { CLIENT_CATEGORIES, SUPPLIER_CATEGORIES } from '../lib/data';
import {
  fetchContacts, upsertContact, deleteContact,
  fetchTasks, upsertTask, deleteTask,
  fetchAppointments, upsertAppointment, deleteAppointment,
  fetchObjectives,
} from '../lib/db';
import { LOGINS } from '../lib/auth';
import type { Contact, Task, TaskStatut, Appointment, Objective } from '../lib/types';
import { loadConvs, findConvByPhone } from '../lib/whatsapp';

const tagForTask = (s: TaskStatut) =>
  s === 'complété' ? 'success' : s === 'en cours' ? 'info' : 'warning';

/* ─── Tasks ─────────────────────────────────── */
const emptyTask = (): Task => ({
  id: '', titre: '', assignee: '', statut: 'à faire', priorite: 'normale', due: '',
});

export function Tasks({ assignee }: { assignee?: string }) {
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | TaskStatut>('all');
  const [mode, setMode] = useState<ViewMode>('list');
  const [selected, setSelected] = useState<Task | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);

  useEffect(() => {
    let alive = true;
    fetchTasks()
      .then((rows) => { if (alive) { setAllTasks(rows); setLoading(false); } })
      .catch((e) => { console.error(e); if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const saveTask = async (t: Task) => {
    try {
      const saved = await upsertTask(t);
      setAllTasks((prev) => {
        const idx = prev.findIndex((x) => x.id === saved.id);
        if (idx >= 0) return prev.map((x, i) => i === idx ? saved : x);
        return [saved, ...prev];
      });
      setEditing(null);
      setSelected(null);
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la sauvegarde de la tâche.');
    }
  };

  const removeTask = async (id: string) => {
    try {
      await deleteTask(id);
      setAllTasks((prev) => prev.filter((t) => t.id !== id));
      setSelected(null);
    } catch (e) { console.error(e); }
  };

  const list = useMemo(
    () =>
      allTasks
        .filter((t) => (assignee ? t.assignee === assignee : true))
        .filter((t) => (filter === 'all' ? true : t.statut === filter))
        .filter((t) => (!search.trim() ? true : t.titre.toLowerCase().includes(search.toLowerCase()))),
    [allTasks, assignee, filter, search]
  );

  const STATUTS: TaskStatut[] = ['à faire', 'en cours', 'complété'];

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Tâches</div>
          <div className="page-sub">{list.length} tâche{list.length > 1 ? 's' : ''}</div>
        </div>
        <div className="row gap-2">
          <ViewToggle mode={mode} onChange={setMode} />
          <button className="btn btn-primary" onClick={() => setEditing(emptyTask())}>
            <Plus /> <span>Nouvelle tâche</span>
          </button>
        </div>
      </div>

      <div className="row gap-3" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="input-wrap" style={{ flex: 1, maxWidth: 360 }}>
          <span className="input-icon"><SearchIcon /></span>
          <input className="input" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {mode === 'list' && (
          <div className="row gap-1" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 6, padding: 3 }}>
            {(['all', ...STATUTS] as const).map((s) => (
              <button key={s} className={classNames('btn btn-sm', filter === s ? 'btn-primary' : 'btn-ghost')} onClick={() => setFilter(s)}>
                {s === 'all' ? 'Toutes' : s}
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === 'list' ? (
        <div className="card">
          {loading ? (
            <div className="empty"><div className="empty-desc">Chargement…</div></div>
          ) : list.length === 0 ? (
            <Empty icon={<Inbox />} title="Aucune tâche" desc="Créez votre première tâche pour la voir apparaître ici." />
          ) : list.map((t, idx) => (
            <motion.div
              key={t.id}
              className="row-item"
              style={{ cursor: 'pointer' }}
              onClick={() => setSelected(t)}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.025, duration: 0.22 }}
            >
              <Avatar size="sm" initials={t.assignee.slice(0, 2).toUpperCase()} />
              <div className="grow">
                <div className="row-item-title">{t.titre}</div>
                <div className="row-item-sub">Échéance {fmtDate(t.due)} · {t.assignee.split('@')[0]}</div>
              </div>
              {t.priorite === 'haute' && <Tag variant="warning">Priorité haute</Tag>}
              <Tag variant={tagForTask(t.statut)} dot>{t.statut}</Tag>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="kanban">
          {STATUTS.map((stage) => {
            const items = list.filter((t) => t.statut === stage);
            return (
              <div key={stage} className="kanban-col">
                <div className="kanban-col-head">
                  <span>{stage}</span>
                  <span className="sb-item-count">{items.length}</span>
                </div>
                <AnimatePresence initial={false}>
                  {items.map((t) => (
                    <motion.div
                      key={t.id}
                      className="kanban-card"
                      layout
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      onClick={() => setSelected(t)}
                    >
                      <div className="kanban-card-name">{t.titre}</div>
                      <div className="kanban-card-meta">{fmtDate(t.due)}</div>
                      <div className="row gap-2" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                        <Tag>{t.assignee.split('@')[0]}</Tag>
                        {t.priorite === 'haute' && <Tag variant="warning">Haute</Tag>}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {items.length === 0 && (
                  <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
                    Aucune tâche
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected && !editing}
        onClose={() => setSelected(null)}
        title={selected?.titre || ''}
        maxWidth={520}
        footer={
          selected ? (
            <>
              <button className="btn btn-danger btn-sm" onClick={() => removeTask(selected.id)}>
                <Trash /> <span>Supprimer</span>
              </button>
              <div className="grow" />
              <button className="btn" onClick={() => setEditing(selected)}>
                <Edit /> <span>Modifier</span>
              </button>
              <button className="btn btn-primary" onClick={() => setSelected(null)}>Fermer</button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="col gap-4">
            <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
              <Tag variant={tagForTask(selected.statut)} dot>{selected.statut}</Tag>
              <Tag variant={selected.priorite === 'haute' ? 'warning' : undefined}>Priorité {selected.priorite}</Tag>
            </div>
            <div className="col gap-1">
              <div className="fs-xs uppercase fw-600 text-3">Assignée à</div>
              <div className="fs-sm">{selected.assignee || '—'}</div>
            </div>
            <div className="col gap-1">
              <div className="fs-xs uppercase fw-600 text-3">Échéance</div>
              <div className="fs-sm">{fmtDate(selected.due)}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit/Create modal */}
      <TaskForm
        open={!!editing}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={saveTask}
      />
    </PageMotion>
  );
}

/* ─── Task form ─── */
function TaskForm({ open, initial, onClose, onSave }: {
  open: boolean;
  initial: Task | null;
  onClose: () => void;
  onSave: (t: Task) => void;
}) {
  const [t, setT] = useState<Task>(initial || emptyTask());

  useEffect(() => { if (initial) setT(initial); }, [initial]);

  const valid = t.titre.trim().length > 0;
  const founderEmails = Object.keys(LOGINS).filter((e) => LOGINS[e].role === 'founder');
  const allEmails = Object.keys(LOGINS);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.id ? 'Modifier la tâche' : 'Nouvelle tâche'}
      maxWidth={520}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(t)}>
            {t.id ? 'Enregistrer' : 'Créer la tâche'}
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="field">
          <label className="field-label">Titre <span className="req">*</span></label>
          <input
            className="input" autoFocus
            value={t.titre}
            onChange={(e) => setT({ ...t, titre: e.target.value })}
            placeholder="Que faut-il faire ?"
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Assignée à</label>
            <select className="select" value={t.assignee || ''} onChange={(e) => setT({ ...t, assignee: e.target.value })}>
              <option value="">— Personne —</option>
              <optgroup label="Founders">
                {founderEmails.map((e) => <option key={e} value={e}>{LOGINS[e].name}</option>)}
              </optgroup>
              <optgroup label="Commerciaux">
                {allEmails.filter((e) => LOGINS[e].role === 'commercial').map((e) => <option key={e} value={e}>{LOGINS[e].name}</option>)}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label className="field-label">Échéance</label>
            <input className="input" type="date" value={t.due} onChange={(e) => setT({ ...t, due: e.target.value })} />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Statut</label>
            <select className="select" value={t.statut} onChange={(e) => setT({ ...t, statut: e.target.value as TaskStatut })}>
              <option value="à faire">À faire</option>
              <option value="en cours">En cours</option>
              <option value="complété">Complété</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label">Priorité</label>
            <select className="select" value={t.priorite} onChange={(e) => setT({ ...t, priorite: e.target.value as 'haute' | 'normale' })}>
              <option value="normale">Normale</option>
              <option value="haute">Haute</option>
            </select>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ─── Calendar ──────────────────────────────── */
const emptyAppointment = (): Appointment => ({
  id: '', titre: '', date: '', heure: '09:00', lieu: '', assignee: '',
});

export function CalendarView({ assignee }: { assignee?: string }) {
  const [all, setAll] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [editing, setEditing] = useState<Appointment | null>(null);

  useEffect(() => {
    let alive = true;
    fetchAppointments()
      .then((rows) => { if (alive) { setAll(rows); setLoading(false); } })
      .catch((e) => { console.error(e); if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const saveAppt = async (a: Appointment) => {
    try {
      const saved = await upsertAppointment(a);
      setAll((prev) => {
        const idx = prev.findIndex((x) => x.id === saved.id);
        if (idx >= 0) return prev.map((x, i) => i === idx ? saved : x);
        return [saved, ...prev];
      });
      setEditing(null);
      setSelected(null);
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la sauvegarde du RDV.');
    }
  };

  const removeAppt = async (id: string) => {
    try {
      await deleteAppointment(id);
      setAll((prev) => prev.filter((a) => a.id !== id));
      setSelected(null);
    } catch (e) { console.error(e); }
  };

  const list = (assignee ? all.filter((a) => a.assignee === assignee) : all)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Calendrier</div>
          <div className="page-sub">{list.length} RDV à venir</div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(emptyAppointment())}>
          <Plus /> <span>Nouveau RDV</span>
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty"><div className="empty-desc">Chargement…</div></div>
        ) : list.length === 0 ? (
          <Empty icon={<Inbox />} title="Aucun RDV à venir" desc="Crée un RDV pour le voir apparaître." />
        ) : list.map((a, idx) => {
          const d = new Date(a.date);
          const day = d.getDate().toString().padStart(2, '0');
          const month = d.toLocaleDateString('fr-FR', { month: 'short' });
          return (
            <motion.div
              key={a.id}
              className="row-item"
              style={{ cursor: 'pointer' }}
              onClick={() => setSelected(a)}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.025, duration: 0.22 }}
            >
              <div style={{
                width: 52, height: 52, background: 'var(--bg-elev2)', border: '1px solid var(--border)',
                borderRadius: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1, color: 'var(--text-1)' }}>{day}</span>
                <span style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.08, marginTop: 2 }}>{month}</span>
              </div>
              <div className="grow">
                <div className="row-item-title">{a.titre}</div>
                <div className="row-item-sub">{a.heure} · {a.lieu} · {a.assignee.split('@')[0]}</div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <Modal
        open={!!selected && !editing}
        onClose={() => setSelected(null)}
        title={selected?.titre || ''}
        maxWidth={520}
        footer={
          selected ? (
            <>
              <button className="btn btn-danger btn-sm" onClick={() => removeAppt(selected.id)}>
                <Trash /> <span>Supprimer</span>
              </button>
              <div className="grow" />
              <button className="btn" onClick={() => setEditing(selected)}>
                <Edit /> <span>Modifier</span>
              </button>
              <button className="btn btn-primary" onClick={() => setSelected(null)}>Fermer</button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="col gap-4">
            <div className="row gap-2"><Tag variant="accent">{fmtDate(selected.date)}</Tag><Tag>{selected.heure}</Tag></div>
            {selected.lieu && (
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Lieu</div>
                <div className="fs-sm">{selected.lieu}</div>
              </div>
            )}
            {selected.assignee && (
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Participant</div>
                <div className="fs-sm">{selected.assignee}</div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <AppointmentForm
        open={!!editing}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={saveAppt}
      />
    </PageMotion>
  );
}

/* ─── Appointment form ─── */
function AppointmentForm({ open, initial, onClose, onSave }: {
  open: boolean;
  initial: Appointment | null;
  onClose: () => void;
  onSave: (a: Appointment) => void;
}) {
  const [a, setA] = useState<Appointment>(initial || emptyAppointment());

  useEffect(() => { if (initial) setA(initial); }, [initial]);

  const valid = a.titre.trim().length > 0 && a.date && a.heure;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={a.id ? 'Modifier le RDV' : 'Nouveau RDV'}
      maxWidth={520}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(a)}>
            {a.id ? 'Enregistrer' : 'Créer le RDV'}
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="field">
          <label className="field-label">Titre <span className="req">*</span></label>
          <input className="input" autoFocus value={a.titre} onChange={(e) => setA({ ...a, titre: e.target.value })} placeholder="Avec qui, à quel sujet…" />
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Date <span className="req">*</span></label>
            <input className="input" type="date" value={a.date} onChange={(e) => setA({ ...a, date: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Heure <span className="req">*</span></label>
            <input className="input" type="time" value={a.heure} onChange={(e) => setA({ ...a, heure: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Lieu</label>
          <input className="input" value={a.lieu} onChange={(e) => setA({ ...a, lieu: e.target.value })} placeholder="Bangkok, Zoom, Paris…" />
        </div>
        <div className="field">
          <label className="field-label">Participant (Solaire)</label>
          <select className="select" value={a.assignee || ''} onChange={(e) => setA({ ...a, assignee: e.target.value })}>
            <option value="">— Aucun —</option>
            {Object.keys(LOGINS).map((email) => (
              <option key={email} value={email}>{LOGINS[email].name}</option>
            ))}
          </select>
        </div>
      </div>
    </Modal>
  );
}

/* ─── Contacts (Clients / Suppliers) — full CRUD ─── */
const STATUTS = ['Actif', 'En approche', 'À qualifier', 'Froid'];
const PRIORITES = ['Haute', 'Normale'];

function emptyContact(): Contact {
  return {
    id: '',
    prenom: '', nom: '', societe: '', poste: '',
    email: '', tel: '', pays: '', langue: '',
    statut: 'À qualifier', priorite: 'Normale', notes: '',
  };
}

function ContactsList({ title, subtitle, kind }: { title: string; subtitle: string; kind: 'clients' | 'suppliers' }) {
  const dbKind: 'client' | 'supplier' = kind === 'clients' ? 'client' : 'supplier';
  const categories = kind === 'clients' ? CLIENT_CATEGORIES : SUPPLIER_CATEGORIES;

  const [list, setList] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string | 'all'>('all');
  const [selected, setSelected] = useState<Contact | null>(null);
  const [editing, setEditing] = useState<Contact | null>(null);

  // Initial fetch from Supabase (or localStorage fallback)
  useEffect(() => {
    let alive = true;
    fetchContacts(dbKind)
      .then((rows) => { if (alive) { setList(rows); setLoading(false); } })
      .catch((e) => { console.error(e); if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [dbKind]);

  // Compute count per category for chip badges
  const catCounts = useMemo(() => {
    const counts: Record<string, number> = { all: list.length };
    for (const c of categories) counts[c] = 0;
    for (const c of list) {
      if (c.categorie && counts[c.categorie] !== undefined) counts[c.categorie]++;
    }
    return counts;
  }, [list, categories]);

  const filtered = list.filter((c) => {
    if (filterCat !== 'all' && c.categorie !== filterCat) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.societe.toLowerCase().includes(q) ||
      c.prenom.toLowerCase().includes(q) ||
      c.nom.toLowerCase().includes(q) ||
      c.pays.toLowerCase().includes(q) ||
      (c.categorie || '').toLowerCase().includes(q) ||
      (c.poste || '').toLowerCase().includes(q)
    );
  });

  const upsert = async (c: Contact) => {
    try {
      const saved = await upsertContact(c, dbKind);
      setList((prev) => {
        const idx = prev.findIndex((x) => x.id === saved.id);
        if (idx >= 0) return prev.map((x, i) => i === idx ? saved : x);
        return [saved, ...prev];
      });
      setEditing(null);
      setSelected(saved);
    } catch (e) {
      console.error('[upsertContact]', e);
      alert('Erreur lors de la sauvegarde — réessaye.');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteContact(id, dbKind);
      setList((prev) => prev.filter((c) => c.id !== id));
      setSelected(null);
    } catch (e) {
      console.error('[deleteContact]', e);
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">{title}</div>
          <div className="page-sub">{filtered.length} {subtitle}</div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(emptyContact())}>
          <Plus /> <span>Nouveau {kind === 'clients' ? 'client' : 'fournisseur'}</span>
        </button>
      </div>

      {/* Prominent search bar — full width */}
      <div className="input-wrap" style={{ marginBottom: 14 }}>
        <span className="input-icon"><SearchIcon /></span>
        <input
          className="input"
          style={{ height: 44, fontSize: 15 }}
          placeholder={`Rechercher ${kind === 'clients' ? 'un client' : 'un fournisseur'} (société, contact, pays, catégorie…)`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Category filter chips */}
      <div className="chip-group" style={{ marginBottom: 18, overflowX: 'auto', flexWrap: 'nowrap', paddingBottom: 4 }}>
        <button
          className={classNames('chip', filterCat === 'all' && 'active')}
          onClick={() => setFilterCat('all')}
        >
          <span>Toutes</span>
          <span style={{ opacity: 0.6, marginLeft: 4 }}>{catCounts.all}</span>
        </button>
        {categories.map((cat) => {
          const count = catCounts[cat] || 0;
          return (
            <button
              key={cat}
              className={classNames('chip', filterCat === cat && 'active')}
              onClick={() => setFilterCat(cat)}
              disabled={count === 0}
              style={count === 0 ? { opacity: 0.4 } : undefined}
            >
              <span>{cat}</span>
              {count > 0 && <span style={{ opacity: 0.6, marginLeft: 4 }}>{count}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card">
          <div className="empty"><div className="empty-desc">Chargement…</div></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <Empty
            icon={<Building />}
            title={list.length === 0 ? `Aucun ${kind === 'clients' ? 'client' : 'fournisseur'}` : 'Aucun résultat'}
            desc={list.length === 0 ? `Cliquez sur "Nouveau" pour ajouter votre premier ${kind === 'clients' ? 'client' : 'fournisseur'}.` : undefined}
          />
        </div>
      ) : (
        <div className="list-cards list-cards-tight">
          {filtered.map((c) => {
            const initials = (c.societe || c.prenom || '?').slice(0, 2).toUpperCase();
            const fullName = [c.prenom, c.nom].filter((x) => x && x !== '—').join(' ');
            return (
              <motion.div
                key={c.id}
                className="list-card list-card-with-avatar"
                onClick={() => setSelected(c)}
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
              >
                <Avatar initials={initials} />
                <div className="list-card-body">
                  <div className="list-card-row">
                    <div className="list-card-title">{c.societe || '—'}</div>
                    <Tag dot variant={c.statut === 'Actif' ? 'success' : c.statut === 'Froid' ? 'danger' : 'warning'}>{c.statut}</Tag>
                  </div>
                  <div className="list-card-meta">
                    {fullName && <span>{fullName} · </span>}
                    {c.poste || c.pays || '—'}
                  </div>
                  <div className="list-card-foot">
                    <span className="row gap-1">
                      <MapPin style={{ width: 11, height: 11 }} /> {c.pays || '—'}
                    </span>
                    {c.priorite === 'Haute' && <Tag variant="accent">Priorité haute</Tag>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected && !editing}
        onClose={() => setSelected(null)}
        title={selected?.societe || ''}
        maxWidth={560}
        footer={
          selected ? (
            <>
              <button className="btn btn-danger" onClick={() => remove(selected.id)}>
                <Trash /> <span>Supprimer</span>
              </button>
              <div className="grow" />
              <button className="btn" onClick={() => setEditing(selected)}>
                <Edit /> <span>Modifier</span>
              </button>
              <button className="btn btn-primary" onClick={() => setSelected(null)}>Fermer</button>
            </>
          ) : null
        }
      >
        {selected && (() => {
          const waConv = findConvByPhone(selected.tel || '', loadConvs());
          return (
            <div className="col gap-4">
              <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
                <Tag dot variant={selected.statut === 'Actif' ? 'success' : selected.statut === 'Froid' ? 'danger' : 'warning'}>{selected.statut}</Tag>
                <Tag variant={selected.priorite === 'Haute' ? 'accent' : undefined}>{selected.priorite}</Tag>
                {selected.langue && <Tag>{selected.langue}</Tag>}
                {waConv && <Tag variant="success" dot><WhatsAppIcon style={{ width: 11, height: 11 }} /> WhatsApp lié</Tag>}
              </div>
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Contact</div>
                <div className="fs-sm">{[selected.prenom, selected.nom].filter((x) => x && x !== '—').join(' ') || '—'}</div>
                {selected.poste && <div className="fs-xs text-3">{selected.poste}</div>}
              </div>
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Coordonnées</div>
                {selected.email && selected.email !== '—' && <div className="row gap-2 fs-sm"><Mail style={{ width: 14, height: 14, color: 'var(--text-3)' }} /> {selected.email}</div>}
                {selected.tel && selected.tel !== '—' && <div className="row gap-2 fs-sm"><Phone style={{ width: 14, height: 14, color: 'var(--text-3)' }} /> {selected.tel}</div>}
                {selected.pays && <div className="row gap-2 fs-sm"><MapPin style={{ width: 14, height: 14, color: 'var(--text-3)' }} /> {selected.pays}</div>}
              </div>
              {waConv && (
                <div className="card card-pad" style={{ background: 'var(--bg-elev)' }}>
                  <div className="row gap-2" style={{ marginBottom: 4 }}>
                    <WhatsAppIcon style={{ color: '#25D366' }} />
                    <div className="fs-sm fw-600">Conversation WhatsApp</div>
                  </div>
                  <div className="fs-xs text-2" style={{ marginBottom: 12 }}>
                    {waConv.unread > 0
                      ? `${waConv.unread} message${waConv.unread > 1 ? 's' : ''} non lu${waConv.unread > 1 ? 's' : ''}`
                      : 'Synchronisée avec WhatsApp'}
                    · Dernier échange {fmtDate(waConv.lastMessageAt)}
                  </div>
                  <div className="fs-sm text-2" style={{ fontStyle: 'italic', borderLeft: '2px solid var(--border)', paddingLeft: 10 }}>
                    « {waConv.lastPreview} »
                  </div>
                </div>
              )}
              {selected.notes && (
                <div className="col gap-1">
                  <div className="fs-xs uppercase fw-600 text-3">Notes</div>
                  <div className="fs-sm" style={{ lineHeight: 1.6, color: 'var(--text-2)' }}>{selected.notes}</div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Add/Edit modal */}
      <ContactForm
        open={!!editing}
        initial={editing}
        kind={kind}
        onClose={() => setEditing(null)}
        onSave={upsert}
      />
    </PageMotion>
  );
}

function ContactForm({ open, initial, kind, onClose, onSave }: {
  open: boolean;
  initial: Contact | null;
  kind: 'clients' | 'suppliers';
  onClose: () => void;
  onSave: (c: Contact) => void;
}) {
  const [c, setC] = useState<Contact>(initial || emptyContact());
  const categories = kind === 'clients' ? CLIENT_CATEGORIES : SUPPLIER_CATEGORIES;

  // sync state when initial changes (open with different contact)
  useEffect(() => { if (initial) setC(initial); }, [initial]);

  const valid = c.societe.trim().length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={c.id ? `Modifier · ${c.societe || 'sans nom'}` : `Nouveau ${kind === 'clients' ? 'client' : 'fournisseur'}`}
      maxWidth={580}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(c)}>
            {c.id ? 'Enregistrer' : 'Créer'}
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="field-row">
          <div className="field">
            <label className="field-label">Société <span className="req">*</span></label>
            <input className="input" value={c.societe} onChange={(e) => setC({ ...c, societe: e.target.value })} placeholder="Nom de la société" autoFocus />
          </div>
          <div className="field">
            <label className="field-label">Catégorie</label>
            <select className="select" value={c.categorie || ''} onChange={(e) => setC({ ...c, categorie: e.target.value })}>
              <option value="">— Sélectionner —</option>
              {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Prénom</label>
            <input className="input" value={c.prenom} onChange={(e) => setC({ ...c, prenom: e.target.value })} />
          </div>
          <div className="field">
            <label className="field-label">Nom</label>
            <input className="input" value={c.nom} onChange={(e) => setC({ ...c, nom: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Poste</label>
          <input className="input" value={c.poste} onChange={(e) => setC({ ...c, poste: e.target.value })} placeholder="CEO, Sales Director…" />
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Email</label>
            <input className="input" type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} placeholder="contact@société.com" />
          </div>
          <div className="field">
            <label className="field-label">Téléphone</label>
            <input className="input" value={c.tel} onChange={(e) => setC({ ...c, tel: e.target.value })} placeholder="+66 ..." />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Pays / Ville</label>
            <input className="input" value={c.pays} onChange={(e) => setC({ ...c, pays: e.target.value })} placeholder="Bangkok, TH" />
          </div>
          <div className="field">
            <label className="field-label">Langue</label>
            <input className="input" value={c.langue} onChange={(e) => setC({ ...c, langue: e.target.value })} placeholder="EN, FR, TH…" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="field-label">Statut</label>
            <select className="select" value={c.statut} onChange={(e) => setC({ ...c, statut: e.target.value })}>
              {STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Priorité</label>
            <select className="select" value={c.priorite} onChange={(e) => setC({ ...c, priorite: e.target.value })}>
              {PRIORITES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field-label">Notes</label>
          <textarea className="textarea" rows={4} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} placeholder="Contexte, historique, points clés…" />
        </div>
      </div>
    </Modal>
  );
}

export const Clients   = () => <ContactsList title="Clients"      subtitle="prospects et partenaires"  kind="clients" />;
export const Suppliers = () => <ContactsList title="Fournisseurs" subtitle="partenaires actifs"        kind="suppliers" />;

/* ─── Objectives ─────────────────────────────── */
export function Objectives() {
  const [list, setList] = useState<Objective[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchObjectives()
      .then((rows) => { if (alive) { setList(rows); setLoading(false); } })
      .catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Objectifs</div>
          <div className="page-sub">Pilotage des tranches stratégiques</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {loading ? (
            <div className="empty-desc">Chargement…</div>
          ) : list.length === 0 ? (
            <Empty icon={<Inbox />} title="Aucun objectif" desc="Ajoute tes objectifs pour les piloter ici." />
          ) : list.map((o, idx) => (
            <motion.div
              key={o.id}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.03 }}
            >
              <div className="row" style={{ marginBottom: 8 }}>
                <div className="grow">
                  <div className="fs-md fw-600">{o.label}</div>
                  <div className="fs-xs text-3" style={{ marginTop: 2 }}>Tranche {o.tranche} · Pilote : {o.owner}</div>
                </div>
                <span className="fs-md fw-600 tabular text-accent">{o.progress}%</span>
              </div>
              <div className="progress">
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${o.progress}%` }}
                  transition={{ duration: 0.7, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </PageMotion>
  );
}

/* ─── Calculator ────────────────────────────── */
export function CalculatorView() {
  const [machines, setMachines] = useState(50);
  const [refillPrice, setRefillPrice] = useState(192);
  const [refillsPerMonth, setRefillsPerMonth] = useState(8);
  const monthly = machines * refillPrice * refillsPerMonth;
  const annual = monthly * 12;

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Calculateur</div>
          <div className="page-sub">Simulation revenus récurrents</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
          <div className="col gap-4">
            <div className="field">
              <label className="field-label">Nombre de machines déployées</label>
              <input className="input tabular" type="number" value={machines} onChange={(e) => setMachines(parseInt(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label className="field-label">Prix par refill (€)</label>
              <input className="input tabular" type="number" value={refillPrice} onChange={(e) => setRefillPrice(parseInt(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label className="field-label">Refills par machine / mois</label>
              <input className="input tabular" type="number" value={refillsPerMonth} onChange={(e) => setRefillsPerMonth(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="col gap-3">
            <div className="kpi" style={{ padding: 24 }}>
              <div className="kpi-label">Revenu mensuel</div>
              <div className="kpi-value text-accent" style={{ fontSize: 32 }}>{fmtMoney(monthly)}</div>
            </div>
            <div className="kpi" style={{ padding: 24, background: 'var(--accent-soft)', borderColor: 'transparent' }}>
              <div className="kpi-label" style={{ color: 'var(--accent)' }}>Revenu annuel projeté</div>
              <div className="kpi-value text-accent" style={{ fontSize: 36 }}>{fmtMoney(annual)}</div>
            </div>
          </div>
        </div>
      </div>
    </PageMotion>
  );
}
