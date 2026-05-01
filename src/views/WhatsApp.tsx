import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Modal, PageMotion, Tag } from '../components/ui';
import {
  Search as SearchIcon, Send, WhatsApp as WhatsAppIcon, Phone, Zap, Link2,
  Edit, Plus, Trash, Power, MessageSquare, Sparkles, Check, ArrowLeft,
  Settings as SettingsIcon, Lock,
} from '../icons';
import {
  loadConvs, saveConvs, loadMsgs, saveMsgs, loadSettings, saveSettings,
  loadAutomations, saveAutomations,
  authorOf, normalizePhone, matchAutomation, TRIGGER_LABELS,
  type WaConversation, type WaMessage, type WaAutomation, type AutomationTrigger,
  type ContactKind,
} from '../lib/whatsapp';
import { getCurrentUser } from '../lib/auth';
import { loadClients, saveClients, loadSuppliers, saveSuppliers } from '../lib/data';
import type { Contact } from '../lib/types';
import { classNames, fmtDate } from '../lib/format';

type Tab = 'messages' | 'automations' | 'settings';

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
function fmtDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date(today); yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yest.toDateString())  return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}
function fmtPreviewTime(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return fmtTime(iso);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function WhatsAppView() {
  const [tab, setTab] = useState<Tab>('messages');

  const [settings, setSettings] = useState(() => loadSettings());
  const [convs, setConvs] = useState<WaConversation[]>(() => loadConvs());
  const [msgs, setMsgs] = useState<WaMessage[]>(() => loadMsgs());
  const [autos, setAutos] = useState<WaAutomation[]>(() => loadAutomations());

  useEffect(() => { saveConvs(convs); }, [convs]);
  useEffect(() => { saveMsgs(msgs); }, [msgs]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { saveAutomations(autos); }, [autos]);

  /* ── Setup state ─────────────────────────── */
  const [phoneInput, setPhoneInput] = useState('');
  const connect = () => {
    if (!phoneInput.trim()) return;
    setSettings({ connectedNumber: phoneInput.trim(), connectedAt: new Date().toISOString() });
    setPhoneInput('');
  };

  if (!settings.connectedNumber) {
    return (
      <PageMotion>
        <div className="page-header">
          <div>
            <div className="page-title">WhatsApp</div>
            <div className="page-sub">Centralisez les échanges clients & candidats</div>
          </div>
        </div>

        <div className="wa-setup">
          <div className="wa-setup-icon"><WhatsAppIcon /></div>
          <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, letterSpacing: '-0.01em' }}>
            Connectez votre numéro WhatsApp Business
          </h3>
          <p className="fs-sm text-2" style={{ marginBottom: 24, lineHeight: 1.65 }}>
            Une fois connecté, tous les founders pourront voir et répondre aux conversations
            depuis ce dashboard. Chaque réponse sera attribuée à son auteur.
          </p>
          <div className="field" style={{ textAlign: 'left', marginBottom: 16 }}>
            <label className="field-label">Numéro WhatsApp Business</label>
            <div className="input-wrap">
              <span className="input-icon"><Phone /></span>
              <input
                className="input"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+66 ..."
                autoFocus
              />
            </div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" onClick={connect} disabled={!phoneInput.trim()}>
            <WhatsAppIcon /> <span>Connecter le numéro</span>
          </button>
          <div className="fs-xs text-3" style={{ marginTop: 16, lineHeight: 1.6 }}>
            En production, cela déclenchera l'authentification via WhatsApp Business API
            (Meta Cloud API ou Twilio). En démo, les conversations sont simulées localement.
          </div>
        </div>
      </PageMotion>
    );
  }

  /* ── Connected state ─────────────────────── */
  const waUnread = convs.reduce((s, c) => s + c.unread, 0);
  const enabledAutos = autos.filter((a) => a.enabled).length;

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">WhatsApp</div>
          <div className="page-sub">
            <span className="row gap-2" style={{ display: 'inline-flex', flexWrap: 'wrap' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: '#25D366', display: 'inline-block' }} />
              <span><strong style={{ color: 'var(--text-1)' }}>{settings.connectedNumber}</strong></span>
              <Tag variant="accent"><Lock style={{ width: 11, height: 11 }} /> Partagé entre founders</Tag>
            </span>
          </div>
        </div>
        <div className="row gap-2">
          <div className="tabs-pill" role="tablist">
            <button
              role="tab" aria-selected={tab === 'messages'}
              className={classNames(tab === 'messages' && 'active')}
              onClick={() => setTab('messages')}
            >
              <MessageSquare /> <span>Messages</span>
              {waUnread > 0 && <span className="sb-item-count">{waUnread}</span>}
            </button>
            <button
              role="tab" aria-selected={tab === 'automations'}
              className={classNames(tab === 'automations' && 'active')}
              onClick={() => setTab('automations')}
            >
              <Zap /> <span>Automatisations</span>
              {enabledAutos > 0 && <span className="sb-item-count">{enabledAutos}</span>}
            </button>
            <button
              role="tab" aria-selected={tab === 'settings'}
              className={classNames(tab === 'settings' && 'active')}
              onClick={() => setTab('settings')}
            >
              <SettingsIcon /> <span>Paramètres</span>
            </button>
          </div>
        </div>
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        {tab === 'messages'    && <MessagesPane convs={convs} setConvs={setConvs} msgs={msgs} setMsgs={setMsgs} autos={autos} setAutos={setAutos} />}
        {tab === 'automations' && <AutomationsPane autos={autos} setAutos={setAutos} />}
        {tab === 'settings'    && <WaSettingsPane settings={settings} onUpdate={setSettings} />}
      </motion.div>
    </PageMotion>
  );
}

/* ════════════════════════════════════════════════
   MESSAGES PANE
   ════════════════════════════════════════════════ */
function MessagesPane({
  convs, setConvs, msgs, setMsgs, autos, setAutos,
}: {
  convs: WaConversation[]; setConvs: (v: WaConversation[]) => void;
  msgs: WaMessage[]; setMsgs: (v: WaMessage[]) => void;
  autos: WaAutomation[]; setAutos: (v: WaAutomation[]) => void;
}) {
  const user = getCurrentUser();
  const [activeId, setActiveId] = useState<string | null>(() => {
    // On mobile, start on the list view; on desktop pre-select first conv
    if (typeof window !== 'undefined' && window.innerWidth <= 720) return null;
    return convs[0]?.id || null;
  });
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [ficheOpen, setFicheOpen] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  // Mark active conv as read
  useEffect(() => {
    if (!activeId) return;
    if (convs.find((c) => c.id === activeId)?.unread) {
      setConvs(convs.map((c) => (c.id === activeId ? { ...c, unread: 0 } : c)));
    }
  }, [activeId]); // eslint-disable-line

  // Auto-scroll on conv change / new msg
  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [activeId, msgs]);

  const filteredConvs = useMemo(() => {
    if (!search.trim()) return convs;
    const q = search.toLowerCase();
    return convs.filter((c) => c.name.toLowerCase().includes(q) || c.lastPreview.toLowerCase().includes(q));
  }, [convs, search]);

  const activeConv = (activeId ? convs.find((c) => c.id === activeId) : null) ?? null;
  const thread = useMemo(
    () => msgs.filter((m) => m.convId === activeId).slice().sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
    [msgs, activeId]
  );

  const send = () => {
    if (!draft.trim() || !activeId || !user) return;
    const now = new Date().toISOString();
    const newMsg: WaMessage = {
      id: 'm' + Date.now(),
      convId: activeId,
      direction: 'out',
      text: draft.trim(),
      sentAt: now,
      authorEmail: user.email,
    };
    setMsgs([...msgs, newMsg]);
    setConvs(convs.map((c) =>
      c.id === activeId ? { ...c, lastMessageAt: now, lastPreview: draft.trim(), unread: 0 } : c
    ));
    setDraft('');
  };

  /* Simulate an incoming message for testing automations */
  const simulateIncoming = (text: string) => {
    if (!activeId) return;
    const now = new Date().toISOString();
    const incoming: WaMessage = {
      id: 'm' + Date.now(),
      convId: activeId,
      direction: 'in',
      text,
      sentAt: now,
    };
    const newMsgs = [...msgs, incoming];

    // Test automation rules
    const isFirst = !msgs.some((m) => m.convId === activeId);
    const matched = matchAutomation(text, isFirst, autos);

    if (matched) {
      const reply: WaMessage = {
        id: 'm' + (Date.now() + 1),
        convId: activeId,
        direction: 'out',
        text: matched.response,
        sentAt: new Date(Date.now() + 1000).toISOString(),
        // No authorEmail = automated
      };
      setMsgs([...newMsgs, reply]);
      setAutos(autos.map((a) => (a.id === matched.id ? { ...a, triggeredCount: a.triggeredCount + 1 } : a)));
      setConvs(convs.map((c) =>
        c.id === activeId
          ? { ...c, lastMessageAt: reply.sentAt, lastPreview: '🤖 ' + matched.response.slice(0, 60) }
          : c
      ));
    } else {
      setMsgs(newMsgs);
      setConvs(convs.map((c) =>
        c.id === activeId
          ? { ...c, lastMessageAt: now, lastPreview: text, unread: c.unread + 1 }
          : c
      ));
    }
  };

  const renameConv = (newName: string) => {
    if (!activeConv) return;
    const trimmed = newName.trim();
    if (!trimmed || trimmed === activeConv.name) { setEditingName(false); return; }
    const initials = trimmed.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
    setConvs(convs.map((c) => (c.id === activeConv.id ? { ...c, name: trimmed, initials } : c)));
    // If linked to a CRM contact, also update it there
    if (activeConv.linkedContactId && activeConv.linkedContactKind) {
      const isClient = activeConv.linkedContactKind === 'client';
      const list = isClient ? loadClients() : loadSuppliers();
      const idx = list.findIndex((x) => x.id === activeConv.linkedContactId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], societe: trimmed };
        if (isClient) saveClients(list); else saveSuppliers(list);
      }
    }
    setEditingName(false);
  };

  const onLink = (kind: ContactKind, contact: Contact) => {
    if (!activeConv) return;
    setConvs(convs.map((c) =>
      c.id === activeConv.id
        ? { ...c, linkedContactId: contact.id, linkedContactKind: kind, name: contact.societe || c.name }
        : c
    ));
    setLinkOpen(false);
  };

  const onUnlink = () => {
    if (!activeConv) return;
    setConvs(convs.map((c) =>
      c.id === activeConv.id ? { ...c, linkedContactId: undefined, linkedContactKind: undefined } : c
    ));
    setFicheOpen(false);
  };

  return (
    <div className={classNames('wa', !activeId && 'show-list')}>
      {/* LEFT — conversations */}
      <div className="wa-left">
        <div className="wa-left-head">
          <div className="logo-mark" style={{ width: 28, height: 28, fontSize: 11, background: 'linear-gradient(135deg, #25D366, #128C7E)' }}>
            <WhatsAppIcon style={{ width: 14, height: 14 }} />
          </div>
          <div>
            <div className="fs-sm fw-600">Conversations</div>
            <div className="fs-xs text-3">{convs.reduce((s, c) => s + c.unread, 0)} non lus</div>
          </div>
        </div>
        <div className="wa-left-search">
          <div className="input-wrap">
            <span className="input-icon"><SearchIcon /></span>
            <input className="input" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="wa-list">
          {filteredConvs.map((c) => (
            <div
              key={c.id}
              className={classNames('wa-conv', activeId === c.id && 'active')}
              onClick={() => { setActiveId(c.id); setEditingName(false); }}
            >
              <Avatar initials={c.initials} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="wa-conv-name">{c.name}</div>
                <div className="wa-conv-preview">{c.lastPreview}</div>
              </div>
              <div className="wa-conv-meta">
                <span className="wa-conv-time">{fmtPreviewTime(c.lastMessageAt)}</span>
                {c.unread > 0 && <span className="wa-unread">{c.unread}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT — thread */}
      {activeConv ? (
        <div className="wa-right">
          <div className="wa-right-head">
            <button
              className="btn btn-icon btn-sm btn-ghost wa-back"
              onClick={() => setActiveId(null)}
              aria-label="Retour aux conversations"
              style={{ marginRight: 4 }}
            >
              <ArrowLeft />
            </button>
            <Avatar initials={activeConv.initials} />
            <div className="grow" style={{ minWidth: 0 }}>
              {editingName ? (
                <input
                  autoFocus
                  className="wa-name-edit"
                  defaultValue={activeConv.name}
                  onBlur={(e) => renameConv(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    if (e.key === 'Escape') setEditingName(false);
                  }}
                />
              ) : (
                <div className="row gap-2">
                  <div className="fs-sm fw-600 truncate" style={{ flex: 1, minWidth: 0 }}>{activeConv.name}</div>
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setEditingName(true)} title="Renommer">
                    <Edit />
                  </button>
                </div>
              )}
              <div className="row gap-3" style={{ marginTop: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="fs-xs text-3">{activeConv.number}</span>
                {activeConv.linkedContactId ? (
                  <button
                    className="wa-link-pill"
                    onClick={() => setFicheOpen(true)}
                    title="Voir la fiche contact"
                    style={{ cursor: 'pointer', border: '1px solid rgba(212, 168, 83, 0.25)' }}
                  >
                    <Link2 /> {activeConv.linkedContactKind === 'client' ? 'Client' : 'Fournisseur'} ·
                    Voir fiche →
                  </button>
                ) : (
                  <button className="btn btn-sm" onClick={() => setLinkOpen(true)}>
                    <Link2 /> <span>Ajouter aux contacts</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="wa-thread" ref={threadRef}>
            {(() => {
              const out: React.ReactNode[] = [];
              let lastDay = '';
              thread.forEach((m) => {
                const day = fmtDay(m.sentAt);
                if (day !== lastDay) {
                  out.push(<div key={'day-' + m.id} className="wa-day-sep">{day}</div>);
                  lastDay = day;
                }
                const author = m.direction === 'out' ? authorOf(m.authorEmail) : null;
                const isBot = m.direction === 'out' && !m.authorEmail;
                out.push(
                  <motion.div
                    key={m.id}
                    className={classNames('wa-msg', m.direction)}
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="wa-bubble">{m.text}</div>
                    <div className="wa-msg-meta">
                      {isBot ? (
                        <span className="wa-bot-tag"><Zap /> Auto</span>
                      ) : author ? (
                        <span className="wa-msg-author">
                          <span
                            className="avatar"
                            style={{
                              background: author.color, color: '#fff',
                              border: 'none', width: 16, height: 16, fontSize: 9,
                            }}
                          >{author.initials}</span>
                          {author.name}
                        </span>
                      ) : null}
                      <span>{fmtTime(m.sentAt)}</span>
                    </div>
                  </motion.div>
                );
              });
              return out;
            })()}
          </div>

          <div className="wa-compose">
            <div className="wa-compose-row">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Répondre en tant que ${user?.name || 'vous'}…`}
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <button
                className="btn btn-primary btn-icon"
                style={{ width: 44, height: 44 }}
                onClick={send}
                disabled={!draft.trim()}
                aria-label="Envoyer"
              >
                <Send />
              </button>
            </div>
            <div className="wa-compose-as row gap-2" style={{ flexWrap: 'wrap' }}>
              <span>
                Vous répondez en tant que <strong>{user?.name}</strong> — votre nom apparaîtra sur le message.
              </span>
              <div className="grow" />
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const text = prompt('Simuler un message entrant :', 'Bonjour, je voudrais un devis');
                  if (text) simulateIncoming(text);
                }}
                title="Simule un message entrant pour tester les automatisations"
              >
                <Sparkles /> <span>Simuler entrant</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="wa-empty">
          <WhatsAppIcon style={{ width: 56, height: 56, color: 'var(--text-3)', marginBottom: 14 }} />
          <div className="fs-md fw-600" style={{ color: 'var(--text-1)' }}>Sélectionnez une conversation</div>
          <div className="fs-sm" style={{ marginTop: 4 }}>Choisissez un contact à gauche pour voir l'historique.</div>
        </div>
      )}

      <LinkContactModal
        open={linkOpen}
        conv={activeConv}
        onClose={() => setLinkOpen(false)}
        onLink={onLink}
      />

      <ContactFicheModal
        open={ficheOpen}
        conv={activeConv}
        onClose={() => setFicheOpen(false)}
        onUnlink={onUnlink}
      />
    </div>
  );
}

/* ════════════════════════════════════════════════
   CONTACT FICHE MODAL — opened from chat link pill
   Shows full contact + prominent Notes section
   ════════════════════════════════════════════════ */
function ContactFicheModal({
  open, conv, onClose, onUnlink,
}: {
  open: boolean;
  conv: WaConversation | null;
  onClose: () => void;
  onUnlink: () => void;
}) {
  const [contact, setContact] = useState<Contact | null>(null);
  const [tab, setTab] = useState<'details' | 'notes'>('details');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open || !conv?.linkedContactId || !conv.linkedContactKind) return;
    const list = conv.linkedContactKind === 'client' ? loadClients() : loadSuppliers();
    const c = list.find((x) => x.id === conv.linkedContactId);
    if (c) {
      setContact(c);
      setNotes(c.notes || '');
      setTab('details');
    }
  }, [open, conv]);

  const save = () => {
    if (!contact || !conv?.linkedContactKind) return;
    const updated = { ...contact, notes };
    if (conv.linkedContactKind === 'client') {
      const list = loadClients();
      saveClients(list.map((c) => (c.id === contact.id ? updated : c)));
    } else {
      const list = loadSuppliers();
      saveSuppliers(list.map((c) => (c.id === contact.id ? updated : c)));
    }
    setContact(updated);
  };

  if (!conv) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contact?.societe || 'Fiche contact'}
      maxWidth={580}
      footer={
        <>
          <button className="btn btn-danger btn-sm" onClick={onUnlink}>
            <Link2 /> <span>Délier de la conv</span>
          </button>
          <div className="grow" />
          <button className="btn btn-ghost" onClick={onClose}>Fermer</button>
          {tab === 'notes' && (
            <button className="btn btn-primary" onClick={() => { save(); onClose(); }}>
              <Check /> <span>Enregistrer</span>
            </button>
          )}
        </>
      }
    >
      {!contact ? (
        <div className="empty"><div className="empty-title">Contact introuvable</div></div>
      ) : (
        <div className="col gap-4">
          <div className="row gap-3" style={{ alignItems: 'center' }}>
            <Avatar initials={(contact.societe || '?').slice(0, 2).toUpperCase()} size="lg" />
            <div className="grow">
              <div className="fs-md fw-600">{contact.societe || '—'}</div>
              <div className="fs-xs text-3">
                {[contact.prenom, contact.nom].filter((x) => x && x !== '—').join(' ')}
                {contact.poste && ` · ${contact.poste}`}
              </div>
            </div>
            <Tag variant={conv.linkedContactKind === 'client' ? 'info' : 'accent'} dot>
              {conv.linkedContactKind === 'client' ? 'Client' : 'Fournisseur'}
            </Tag>
          </div>

          <div className="tabs-pill" role="tablist">
            <button
              role="tab" aria-selected={tab === 'details'}
              className={classNames(tab === 'details' && 'active')}
              onClick={() => setTab('details')}
            >
              <span>Détails</span>
            </button>
            <button
              role="tab" aria-selected={tab === 'notes'}
              className={classNames(tab === 'notes' && 'active')}
              onClick={() => setTab('notes')}
            >
              <Edit /> <span>Notes</span>
            </button>
          </div>

          {tab === 'details' && (
            <div className="col gap-3">
              <div className="row gap-2 fs-sm" style={{ flexWrap: 'wrap' }}>
                <Tag dot variant={contact.statut === 'Actif' ? 'success' : contact.statut === 'Froid' ? 'danger' : 'warning'}>
                  {contact.statut}
                </Tag>
                {contact.priorite === 'Haute' && <Tag variant="accent">Priorité haute</Tag>}
                {contact.langue && <Tag>{contact.langue}</Tag>}
              </div>
              <div className="col gap-1">
                <div className="fs-xs uppercase fw-600 text-3">Coordonnées</div>
                <div className="fs-sm">{contact.email && contact.email !== '—' ? contact.email : '—'}</div>
                <div className="fs-sm text-2">{contact.tel && contact.tel !== '—' ? contact.tel : '—'}</div>
                <div className="fs-sm text-2">{contact.pays || '—'}</div>
              </div>
              <div className="card card-pad" style={{ background: 'var(--bg-elev)' }}>
                <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 6 }}>Conversation WhatsApp</div>
                <div className="fs-sm">{conv.number}</div>
                <div className="fs-xs text-3" style={{ marginTop: 4 }}>
                  Dernier échange : {fmtDate(conv.lastMessageAt)}
                </div>
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="col gap-2">
              <div className="fs-xs text-3" style={{ lineHeight: 1.55 }}>
                Notes internes — visibles par tous les founders. Idéal pour consigner ce
                qui se dit pendant les conversations WhatsApp.
              </div>
              <textarea
                className="textarea"
                rows={10}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes sur ce contact, points discutés, prochaines actions…"
                autoFocus
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ════════════════════════════════════════════════
   LINK TO CRM CONTACT
   ════════════════════════════════════════════════ */
function LinkContactModal({
  open, conv, onClose, onLink,
}: {
  open: boolean;
  conv: WaConversation | null;
  onClose: () => void;
  onLink: (kind: ContactKind, c: Contact) => void;
}) {
  const [innerTab, setInnerTab] = useState<'existing' | 'new'>('existing');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<ContactKind>('client');

  // New contact form
  const [c, setC] = useState<Contact>({
    id: '', prenom: '', nom: '', societe: '', poste: '',
    email: '', tel: '', pays: '', langue: '',
    statut: 'À qualifier', priorite: 'Normale', notes: '',
  });

  useEffect(() => {
    if (open && conv) {
      setC((prev) => ({
        ...prev,
        id: '',
        societe: conv.name,
        tel: conv.number,
      }));
      setInnerTab('existing');
      setSearch('');
    }
  }, [open, conv]);

  const matches = useMemo(() => {
    const allClients = loadClients();
    const allSuppliers = loadSuppliers();
    const q = search.trim().toLowerCase();
    const filter = (x: Contact) =>
      !q ||
      x.societe.toLowerCase().includes(q) ||
      x.prenom.toLowerCase().includes(q) ||
      x.nom.toLowerCase().includes(q) ||
      normalizePhone(x.tel) === normalizePhone(conv?.number || '');
    return [
      ...allClients.filter(filter).map((x) => ({ kind: 'client' as ContactKind, c: x })),
      ...allSuppliers.filter(filter).map((x) => ({ kind: 'supplier' as ContactKind, c: x })),
    ];
  }, [search, conv, open]);

  const createNew = () => {
    if (!c.societe.trim()) return;
    const id = (kind === 'client' ? 'c' : 's') + Date.now();
    const created: Contact = { ...c, id };
    if (kind === 'client') {
      const list = loadClients();
      saveClients([created, ...list]);
    } else {
      const list = loadSuppliers();
      saveSuppliers([created, ...list]);
    }
    onLink(kind, created);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajouter aux contacts"
      maxWidth={580}
      footer={
        innerTab === 'new' ? (
          <>
            <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
            <button className="btn btn-primary" onClick={createNew} disabled={!c.societe.trim()}>
              Créer le {kind === 'client' ? 'client' : 'fournisseur'} et lier
            </button>
          </>
        ) : null
      }
    >
      <div className="tabs-pill" style={{ marginBottom: 18 }}>
        <button className={classNames(innerTab === 'existing' && 'active')} onClick={() => setInnerTab('existing')}>
          Lier à un contact existant
        </button>
        <button className={classNames(innerTab === 'new' && 'active')} onClick={() => setInnerTab('new')}>
          <Plus /> <span>Créer nouveau</span>
        </button>
      </div>

      {innerTab === 'existing' ? (
        <div className="col gap-3">
          <div className="input-wrap">
            <span className="input-icon"><SearchIcon /></span>
            <input
              className="input"
              autoFocus
              placeholder="Rechercher société, contact…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)' }}>
            {matches.length === 0 ? (
              <div className="empty" style={{ padding: 32 }}>
                <div className="empty-title">Aucun contact trouvé</div>
                <div className="empty-desc">Créez un nouveau contact en cliquant sur l'onglet ci-dessus.</div>
              </div>
            ) : matches.map(({ kind: k, c: ct }) => (
              <div
                key={k + '-' + ct.id}
                className="row-item"
                style={{ cursor: 'pointer', padding: '12px 14px' }}
                onClick={() => onLink(k, ct)}
              >
                <Avatar initials={(ct.societe || ct.prenom || '?').slice(0, 2).toUpperCase()} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row gap-2" style={{ alignItems: 'center' }}>
                    <span className="row-item-title">{ct.societe || '—'}</span>
                    <Tag variant={k === 'client' ? 'info' : 'accent'}>{k === 'client' ? 'Client' : 'Fournisseur'}</Tag>
                  </div>
                  <div className="row-item-sub">
                    {[ct.prenom, ct.nom].filter((x) => x && x !== '—').join(' ')} · {ct.tel || '—'}
                  </div>
                </div>
                {normalizePhone(ct.tel) === normalizePhone(conv?.number || '') && (
                  <Tag variant="success" dot>Numéro identique</Tag>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="col gap-4">
          <div className="field">
            <label className="field-label">Type de contact</label>
            <div className="row gap-2">
              <button
                className={classNames('chip', kind === 'client' && 'active')}
                onClick={() => setKind('client')}
              >
                {kind === 'client' && <Check style={{ width: 12, height: 12 }} />}
                <span>Client</span>
              </button>
              <button
                className={classNames('chip', kind === 'supplier' && 'active')}
                onClick={() => setKind('supplier')}
              >
                {kind === 'supplier' && <Check style={{ width: 12, height: 12 }} />}
                <span>Fournisseur</span>
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Société <span className="req">*</span></label>
            <input className="input" value={c.societe} onChange={(e) => setC({ ...c, societe: e.target.value })} placeholder="Nom de la société" />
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
          <div className="field-row">
            <div className="field">
              <label className="field-label">Email</label>
              <input className="input" type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Téléphone</label>
              <input className="input" value={c.tel} onChange={(e) => setC({ ...c, tel: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Notes</label>
            <textarea className="textarea" rows={3} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ════════════════════════════════════════════════
   AUTOMATIONS PANE
   ════════════════════════════════════════════════ */
function AutomationsPane({
  autos, setAutos,
}: {
  autos: WaAutomation[]; setAutos: (v: WaAutomation[]) => void;
}) {
  const [editing, setEditing] = useState<WaAutomation | null>(null);

  const empty: WaAutomation = {
    id: '',
    name: '',
    enabled: true,
    trigger: 'contains',
    pattern: '',
    caseSensitive: false,
    response: '',
    delaySec: 0,
    createdAt: new Date().toISOString().slice(0, 10),
    triggeredCount: 0,
  };

  const upsert = (a: WaAutomation) => {
    const id = a.id || 'auto' + Date.now();
    const next = a.id ? autos.map((x) => (x.id === a.id ? { ...a, id } : x)) : [{ ...a, id }, ...autos];
    setAutos(next);
    setEditing(null);
  };
  const remove = (id: string) => setAutos(autos.filter((a) => a.id !== id));
  const toggle = (id: string) => setAutos(autos.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));

  return (
    <div>
      <div className="row" style={{ marginBottom: 18 }}>
        <div>
          <div className="fs-md fw-600">Règles d'automatisation</div>
          <div className="fs-sm text-2" style={{ marginTop: 2 }}>
            Réponses automatiques envoyées dès qu'un message correspond au déclencheur.
          </div>
        </div>
        <div className="grow" />
        <button className="btn btn-primary" onClick={() => setEditing(empty)}>
          <Plus /> <span>Nouvelle automatisation</span>
        </button>
      </div>

      {autos.length === 0 ? (
        <div className="card">
          <div className="empty" style={{ padding: 64 }}>
            <div className="empty-icon"><Zap /></div>
            <div className="empty-title">Aucune automatisation</div>
            <div className="empty-desc">
              Créez votre première règle pour répondre automatiquement à vos contacts.
            </div>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setEditing(empty)}>
              <Plus /> <span>Nouvelle automatisation</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="col gap-3">
          {autos.map((a) => (
            <motion.div
              key={a.id}
              layout
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={classNames('auto-card', !a.enabled && 'disabled')}
            >
              <div className="auto-card-icon"><Zap /></div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="auto-card-name">{a.name}</div>
                    <div className="auto-card-trig">
                      {TRIGGER_LABELS[a.trigger]}
                      {a.trigger !== 'first_message' && a.pattern && (
                        <> : <code>{a.pattern}</code></>
                      )}
                    </div>
                  </div>
                  <label className="switch" title={a.enabled ? 'Désactiver' : 'Activer'}>
                    <input type="checkbox" checked={a.enabled} onChange={() => toggle(a.id)} />
                    <span className="switch-slider" />
                  </label>
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setEditing(a)} aria-label="Modifier">
                    <Edit />
                  </button>
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => remove(a.id)} aria-label="Supprimer" style={{ color: 'var(--danger)' }}>
                    <Trash />
                  </button>
                </div>
                <div className="auto-card-resp">{a.response}</div>
                <div className="auto-card-stats">
                  <span className="row gap-1"><Power style={{ width: 11, height: 11 }} /> {a.enabled ? 'Active' : 'Inactive'}</span>
                  <span>·</span>
                  <span>Déclenchée {a.triggeredCount} fois</span>
                  {a.delaySec > 0 && <><span>·</span><span>Délai {a.delaySec}s</span></>}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AutomationForm
        open={!!editing}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={upsert}
      />
    </div>
  );
}

function AutomationForm({
  open, initial, onClose, onSave,
}: {
  open: boolean;
  initial: WaAutomation | null;
  onClose: () => void;
  onSave: (a: WaAutomation) => void;
}) {
  const [a, setA] = useState<WaAutomation>(initial || ({} as WaAutomation));
  const [testInput, setTestInput] = useState('');

  useEffect(() => { if (initial) { setA(initial); setTestInput(''); } }, [initial]);

  const valid = a.name?.trim().length > 0 && a.response?.trim().length > 0 &&
    (a.trigger === 'first_message' || a.pattern?.trim().length > 0);

  const wouldMatch = useMemo(() => {
    if (!testInput) return null;
    if (a.trigger === 'first_message') return null;
    const t = a.caseSensitive ? testInput : testInput.toLowerCase();
    const p = a.caseSensitive ? a.pattern : a.pattern.toLowerCase();
    if (a.trigger === 'exact') return t.trim() === p.trim();
    if (a.trigger === 'starts_with') return t.trim().startsWith(p.trim());
    if (a.trigger === 'contains') return t.includes(p);
    return false;
  }, [testInput, a]);

  if (!a) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? 'Modifier l\'automatisation' : 'Nouvelle automatisation'}
      maxWidth={620}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(a)}>
            {initial?.id ? 'Enregistrer' : 'Créer la règle'}
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="field">
          <label className="field-label">Nom de la règle <span className="req">*</span></label>
          <input
            className="input"
            value={a.name || ''}
            onChange={(e) => setA({ ...a, name: e.target.value })}
            placeholder="Accusé de réception, Hors heures…"
            autoFocus
          />
        </div>

        <div className="field">
          <label className="field-label">Déclencheur</label>
          <select
            className="select"
            value={a.trigger}
            onChange={(e) => setA({ ...a, trigger: e.target.value as AutomationTrigger })}
          >
            {(Object.keys(TRIGGER_LABELS) as AutomationTrigger[]).map((k) => (
              <option key={k} value={k}>{TRIGGER_LABELS[k]}</option>
            ))}
          </select>
        </div>

        {a.trigger !== 'first_message' && (
          <>
            <div className="field">
              <label className="field-label">Motif <span className="req">*</span></label>
              <input
                className="input"
                value={a.pattern || ''}
                onChange={(e) => setA({ ...a, pattern: e.target.value })}
                placeholder={a.trigger === 'contains' ? 'devis, prix, tarif…' : 'Texte exact'}
              />
            </div>
            <label className="checkbox">
              <input type="checkbox" checked={a.caseSensitive || false} onChange={(e) => setA({ ...a, caseSensitive: e.target.checked })} />
              <span className="checkbox-box" />
              <span>Sensible à la casse</span>
            </label>
          </>
        )}

        <div className="field">
          <label className="field-label">Réponse automatique <span className="req">*</span></label>
          <textarea
            className="textarea"
            rows={4}
            value={a.response || ''}
            onChange={(e) => setA({ ...a, response: e.target.value })}
            placeholder="Bonjour, merci pour votre message…"
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label className="field-label">Délai avant envoi (secondes)</label>
            <input
              className="input tabular"
              type="number"
              min={0}
              max={3600}
              value={a.delaySec || 0}
              onChange={(e) => setA({ ...a, delaySec: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="field">
            <label className="field-label">Statut</label>
            <label className="row gap-3" style={{ height: 38, alignItems: 'center' }}>
              <span className="switch">
                <input type="checkbox" checked={a.enabled !== false} onChange={(e) => setA({ ...a, enabled: e.target.checked })} />
                <span className="switch-slider" />
              </span>
              <span className="fs-sm">{a.enabled !== false ? 'Active' : 'Inactive'}</span>
            </label>
          </div>
        </div>

        {/* Test */}
        <div className="card card-pad" style={{ background: 'var(--bg-elev)' }}>
          <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 10, letterSpacing: 0.12 }}>
            Tester la règle
          </div>
          {a.trigger === 'first_message' ? (
            <div className="fs-xs text-2">
              Cette règle se déclenche au premier message d'un nouveau contact, indépendamment du contenu.
            </div>
          ) : (
            <>
              <input
                className="input"
                placeholder="Tapez un message-test pour voir s'il déclenche la règle…"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
              />
              {testInput && wouldMatch !== null && (
                <div
                  className="row gap-2"
                  style={{
                    marginTop: 10,
                    fontSize: 12,
                    color: wouldMatch ? 'var(--success)' : 'var(--text-3)',
                  }}
                >
                  {wouldMatch ? (
                    <><Check style={{ width: 14, height: 14 }} /> <span>La règle se déclenchera</span></>
                  ) : (
                    <span>Ce message ne déclenche pas la règle.</span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ════════════════════════════════════════════════
   SETTINGS PANE — admin-shared connection
   ════════════════════════════════════════════════ */
function WaSettingsPane({
  settings, onUpdate,
}: {
  settings: ReturnType<typeof loadSettings>;
  onUpdate: (s: ReturnType<typeof loadSettings>) => void;
}) {
  const [phone, setPhone] = useState(settings.connectedNumber || '');
  const [editing, setEditing] = useState(false);

  const reconnect = () => {
    if (!phone.trim()) return;
    onUpdate({ connectedNumber: phone.trim(), connectedAt: new Date().toISOString() });
    setEditing(false);
  };
  const disconnect = () => {
    onUpdate({ connectedNumber: null, connectedAt: null });
    setPhone('');
    setEditing(false);
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: 18, alignItems: 'flex-start' }}>
        <div>
          <div className="fs-md fw-600">Connexion WhatsApp Business</div>
          <div className="fs-sm text-2" style={{ marginTop: 2, maxWidth: 540, lineHeight: 1.55 }}>
            Une seule connexion partagée entre tous les founders. L'admin configure le
            numéro et toute l'équipe accède aux mêmes conversations, avec attribution
            des réponses par auteur.
          </div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="row gap-3" style={{ marginBottom: 14, alignItems: 'flex-start' }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: 'linear-gradient(135deg, #25D366, #128C7E)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', flexShrink: 0,
          }}>
            <WhatsAppIcon style={{ width: 22, height: 22 }} />
          </div>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="fs-md fw-600">Numéro WhatsApp Business</div>
            {editing ? (
              <input
                className="input"
                style={{ marginTop: 8 }}
                autoFocus
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+66 ..."
              />
            ) : (
              <div className="fs-md tabular" style={{ marginTop: 4, color: 'var(--text-1)' }}>
                {settings.connectedNumber || 'Non connecté'}
              </div>
            )}
            {settings.connectedAt && !editing && (
              <div className="fs-xs text-3" style={{ marginTop: 4 }}>
                Connecté depuis le {new Date(settings.connectedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </div>
            )}
          </div>
          {!editing ? (
            <button className="btn" onClick={() => setEditing(true)}>
              <Edit /> <span>Modifier</span>
            </button>
          ) : (
            <div className="row gap-2">
              <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setPhone(settings.connectedNumber || ''); }}>
                Annuler
              </button>
              <button className="btn btn-primary btn-sm" onClick={reconnect} disabled={!phone.trim()}>
                <Check /> <span>Enregistrer</span>
              </button>
            </div>
          )}
        </div>

        <div className="card card-pad" style={{ background: 'var(--bg-elev)' }}>
          <div className="row gap-2" style={{ marginBottom: 4 }}>
            <Lock style={{ color: 'var(--accent)' }} />
            <div className="fs-sm fw-600">Connexion partagée entre founders</div>
          </div>
          <div className="fs-xs text-2" style={{ lineHeight: 1.6 }}>
            Sane, Mathéo, Clément et Hugo accèdent au même fil de conversations.
            Chaque message envoyé est attribué automatiquement à son auteur via son
            avatar coloré et son prénom.
          </div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 12, letterSpacing: 0.12 }}>
          Fournisseur API
        </div>
        <div className="col gap-3">
          <div className="row gap-3">
            <Tag variant="info" dot>Recommandé</Tag>
            <div className="grow">
              <div className="fs-sm fw-600">Meta Cloud API (WhatsApp Business)</div>
              <div className="fs-xs text-3">Direct Meta · gratuit jusqu'à 1 000 conversations/mois</div>
            </div>
          </div>
          <div className="row gap-3">
            <Tag>Alternative</Tag>
            <div className="grow">
              <div className="fs-sm fw-600">Twilio / 360dialog</div>
              <div className="fs-xs text-3">Onboarding plus rapide, tarification à la conversation</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <div className="fs-xs uppercase fw-600" style={{ marginBottom: 12, letterSpacing: 0.12, color: 'var(--danger)' }}>
          Zone sensible
        </div>
        <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="fs-sm fw-600">Déconnecter le numéro</div>
            <div className="fs-xs text-3" style={{ marginTop: 2, lineHeight: 1.55, maxWidth: 480 }}>
              L'historique reste sauvegardé. Aucun message ne pourra être envoyé tant qu'aucun numéro n'est reconnecté.
            </div>
          </div>
          <button className="btn btn-danger" onClick={disconnect} disabled={!settings.connectedNumber}>
            <Trash /> <span>Déconnecter</span>
          </button>
        </div>
      </div>
    </div>
  );
}
