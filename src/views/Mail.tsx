import { motion, AnimatePresence } from 'framer-motion';
// AnimatePresence kept for inline reply animation in MailDetail
import { useEffect, useMemo, useState } from 'react';
import { Modal, PageMotion, Avatar, Tag } from '../components/ui';
import {
  Mail as MailIcon, Search as SearchIcon, Send, Star, StarFilled, Reply,
  Settings, Server, Edit, ArrowLeft, Inbox as InboxIcon,
  Paperclip, Check,
} from '../icons';
import { getCurrentUser } from '../lib/auth';
import { classNames, fmtDate } from '../lib/format';
import {
  loadAccounts, saveAccounts, loadMails, saveMails,
  unreadByAccount, totalUnread,
  type MailAccount, type Mail,
} from '../lib/mail';
import { fetchMailAccounts, updateMailAccount } from '../lib/db';

type Tab = 'inbox' | 'settings';

function fmtTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function MailView() {
  const [tab, setTab] = useState<Tab>('inbox');
  const [accounts, setAccounts] = useState<MailAccount[]>([]);
  const [mails, setMails] = useState<Mail[]>(() => loadMails());

  // Fetch accounts from Supabase on mount; fallback to localStorage if empty
  useEffect(() => {
    let alive = true;
    fetchMailAccounts()
      .then((rows) => {
        if (!alive) return;
        if (rows.length > 0) setAccounts(rows);
        else setAccounts(loadAccounts());
      })
      .catch(() => { if (alive) setAccounts(loadAccounts()); });
    return () => { alive = false; };
  }, []);

  // Persist accounts both to Supabase (via updateMailAccount on edit) and to localStorage as backup
  useEffect(() => { if (accounts.length > 0) saveAccounts(accounts); }, [accounts]);
  useEffect(() => { saveMails(mails); }, [mails]);

  const connectedAccounts = accounts.filter((a) => a.connected);
  const noneConnected = connectedAccounts.length === 0;
  const totalU = totalUnread(mails.filter((m) => connectedAccounts.some((a) => a.id === m.accountId)));

  return (
    <PageMotion>
      <div className="page-header">
        <div>
          <div className="page-title">Messagerie</div>
          <div className="page-sub">
            {connectedAccounts.length > 0
              ? `${connectedAccounts.length} boîte${connectedAccounts.length > 1 ? 's' : ''} connectée${connectedAccounts.length > 1 ? 's' : ''} · ${totalU} non lu${totalU > 1 ? 's' : ''}`
              : 'Aucune boîte mail configurée'}
          </div>
        </div>
        <div className="row gap-2">
          <div className="tabs-pill" role="tablist">
            <button
              role="tab" aria-selected={tab === 'inbox'}
              className={classNames(tab === 'inbox' && 'active')}
              onClick={() => setTab('inbox')}
            >
              <InboxIcon /> <span>Boîte</span>
              {totalU > 0 && <span className="sb-item-count">{totalU}</span>}
            </button>
            <button
              role="tab" aria-selected={tab === 'settings'}
              className={classNames(tab === 'settings' && 'active')}
              onClick={() => setTab('settings')}
            >
              <Settings /> <span>Paramètres</span>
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
        {tab === 'inbox' && (
          noneConnected ? (
            <NoAccounts onConfigure={() => setTab('settings')} />
          ) : (
            <InboxPane accounts={accounts} mails={mails} onUpdate={setMails} />
          )
        )}
        {tab === 'settings' && <SettingsPane accounts={accounts} onChange={setAccounts} />}
      </motion.div>
    </PageMotion>
  );
}

/* ════════════════════════════════════════════════ */
/*  No accounts state                                */
/* ════════════════════════════════════════════════ */
function NoAccounts({ onConfigure }: { onConfigure: () => void }) {
  return (
    <div className="card">
      <div className="empty" style={{ padding: '64px 24px' }}>
        <div className="empty-icon"><MailIcon /></div>
        <div className="empty-title">Aucune boîte mail connectée</div>
        <div className="empty-desc">
          Configurez les boîtes mail des founders en IMAP/SMTP. En tant qu'admin,
          vous aurez accès à toutes les boîtes simultanément.
        </div>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={onConfigure}>
          <Settings /> <span>Configurer une boîte</span>
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════ */
/*  Inbox pane — multi-account                       */
/* ════════════════════════════════════════════════ */
function InboxPane({
  accounts, mails, onUpdate,
}: {
  accounts: MailAccount[];
  mails: Mail[];
  onUpdate: (m: Mail[]) => void;
}) {
  const user = getCurrentUser();
  const connected = accounts.filter((a) => a.connected);
  const [accountId, setAccountId] = useState<string>('all');
  const [folder, setFolder] = useState<'inbox' | 'sent'>('inbox');
  const [activeMailId, setActiveMailId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);

  // List for the current selection
  const list = useMemo(() => {
    return mails
      .filter((m) => m.folder === folder)
      .filter((m) => accountId === 'all' || m.accountId === accountId)
      .filter((m) => connected.some((a) => a.id === m.accountId))
      .filter((m) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          m.fromName.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.preview.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  }, [mails, accountId, folder, search, connected]);

  const activeMail = activeMailId ? mails.find((m) => m.id === activeMailId) : null;

  const markRead = (id: string) => {
    onUpdate(mails.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };
  const toggleStar = (id: string) => {
    onUpdate(mails.map((m) => (m.id === id ? { ...m, starred: !m.starred } : m)));
  };

  const sendReply = (text: string) => {
    if (!activeMail || !user || !text.trim()) return;
    const reply: Mail = {
      id: 'em' + Date.now(),
      accountId: activeMail.accountId,
      threadId: activeMail.threadId,
      folder: 'sent',
      fromName: user.name,
      fromEmail: accounts.find((a) => a.id === activeMail.accountId)?.address || user.email,
      to: [activeMail.fromEmail],
      subject: activeMail.subject.startsWith('Re:') ? activeMail.subject : 'Re: ' + activeMail.subject,
      preview: text.slice(0, 100),
      body: text,
      receivedAt: new Date().toISOString(),
      read: true,
      starred: false,
      authorEmail: user.email,
    };
    onUpdate([reply, ...mails]);
  };

  return (
    <div className="mail">
      {/* Account switcher */}
      <div className="mail-accounts">
        <button
          className={classNames('mail-acc', accountId === 'all' && 'active')}
          onClick={() => { setAccountId('all'); setActiveMailId(null); }}
        >
          <span className="mail-acc-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <MailIcon />
          </span>
          <div className="mail-acc-text">
            <div className="mail-acc-name">Toutes les boîtes</div>
            <div className="mail-acc-mail">{connected.length} comptes</div>
          </div>
          <span className="mail-acc-count">{totalUnread(mails.filter((m) => connected.some((a) => a.id === m.accountId)))}</span>
        </button>
        {connected.map((a) => (
          <button
            key={a.id}
            className={classNames('mail-acc', accountId === a.id && 'active')}
            onClick={() => { setAccountId(a.id); setActiveMailId(null); }}
          >
            <span className="mail-acc-icon" style={{ background: a.ownerColor + '22', color: a.ownerColor }}>
              {a.ownerInitials}
            </span>
            <div className="mail-acc-text">
              <div className="mail-acc-name">{a.ownerName}</div>
              <div className="mail-acc-mail truncate">{a.address}</div>
            </div>
            {unreadByAccount(a.id, mails) > 0 && (
              <span className="mail-acc-count">{unreadByAccount(a.id, mails)}</span>
            )}
          </button>
        ))}
      </div>

      <div className={classNames('mail-main', !activeMailId && 'show-list')}>
        {/* List */}
        <div className="mail-list-wrap">
          <div className="mail-list-head">
            <div className="row gap-1" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 6, padding: 3 }}>
              <button className={classNames('btn btn-sm', folder === 'inbox' ? 'btn-primary' : 'btn-ghost')} onClick={() => setFolder('inbox')}>
                Reçus
              </button>
              <button className={classNames('btn btn-sm', folder === 'sent' ? 'btn-primary' : 'btn-ghost')} onClick={() => setFolder('sent')}>
                Envoyés
              </button>
            </div>
            <div className="grow" />
            <button className="btn btn-primary btn-sm" onClick={() => setComposeOpen(true)}>
              <Edit /> <span>Nouveau</span>
            </button>
          </div>

          <div className="mail-list-search">
            <div className="input-wrap">
              <span className="input-icon"><SearchIcon /></span>
              <input className="input" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          <div className="mail-list">
            {list.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                Aucun message
              </div>
            ) : list.map((m) => {
              const acc = accounts.find((a) => a.id === m.accountId);
              return (
                <div
                  key={m.id}
                  className={classNames('mail-item', !m.read && 'unread', activeMailId === m.id && 'active')}
                  onClick={() => { setActiveMailId(m.id); markRead(m.id); }}
                >
                  <div className="mail-item-side">
                    <button
                      className="mail-star"
                      onClick={(e) => { e.stopPropagation(); toggleStar(m.id); }}
                      aria-label={m.starred ? 'Retirer favori' : 'Mettre en favori'}
                    >
                      {m.starred ? <StarFilled color="var(--accent)" /> : <Star />}
                    </button>
                  </div>
                  <div className="mail-item-body">
                    <div className="mail-item-row1">
                      <span className={classNames('mail-from', !m.read && 'fw-700')}>{m.fromName}</span>
                      <span className="mail-time">{fmtTime(m.receivedAt)}</span>
                    </div>
                    <div className={classNames('mail-subject', !m.read && 'fw-600')}>{m.subject}</div>
                    <div className="mail-preview truncate">{m.preview}</div>
                    <div className="row gap-2" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                      {accountId === 'all' && acc && (
                        <Tag>
                          <span style={{
                            width: 8, height: 8, borderRadius: 999,
                            background: acc.ownerColor, display: 'inline-block', marginRight: 4,
                          }} />
                          {acc.ownerName}
                        </Tag>
                      )}
                      {m.hasAttachments && <Tag><Paperclip style={{ width: 10, height: 10 }} /> Pièce jointe</Tag>}
                    </div>
                  </div>
                  {!m.read && <div className="mail-unread-dot" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail */}
        {activeMail ? (
          <MailDetail
            mail={activeMail}
            account={accounts.find((a) => a.id === activeMail.accountId)!}
            user={user}
            onBack={() => setActiveMailId(null)}
            onReply={sendReply}
          />
        ) : (
          <div className="mail-empty">
            <MailIcon style={{ width: 48, height: 48, color: 'var(--text-3)', marginBottom: 12 }} />
            <div className="fs-md fw-600" style={{ color: 'var(--text-1)' }}>Sélectionnez un message</div>
            <div className="fs-sm" style={{ marginTop: 4 }}>Choisissez un email à gauche pour le lire.</div>
          </div>
        )}
      </div>

      <ComposeModal
        open={composeOpen}
        accounts={connected}
        defaultAccountId={accountId !== 'all' ? accountId : connected[0]?.id}
        user={user}
        onClose={() => setComposeOpen(false)}
        onSend={(payload) => {
          onUpdate([{ ...payload, id: 'em' + Date.now(), folder: 'sent', read: true, starred: false, receivedAt: new Date().toISOString(), threadId: 'th' + Date.now(), preview: payload.body.slice(0, 100) }, ...mails]);
          setComposeOpen(false);
        }}
      />
    </div>
  );
}

/* ════════════════════════════════════════════════ */
/*  Mail detail + reply                              */
/* ════════════════════════════════════════════════ */
function MailDetail({
  mail, account, user, onBack, onReply,
}: {
  mail: Mail;
  account: MailAccount;
  user: ReturnType<typeof getCurrentUser>;
  onBack: () => void;
  onReply: (text: string) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');

  const submitReply = () => {
    if (!replyText.trim()) return;
    onReply(replyText);
    setReplyText('');
    setReplyOpen(false);
  };

  return (
    <div className="mail-detail">
      <div className="mail-detail-head">
        <button className="btn btn-icon btn-sm btn-ghost mail-back" onClick={onBack} aria-label="Retour">
          <ArrowLeft />
        </button>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="fs-md fw-600 truncate">{mail.subject}</div>
          <div className="fs-xs text-3" style={{ marginTop: 2 }}>
            Reçu sur la boîte de <strong style={{ color: account.ownerColor }}>{account.ownerName}</strong> · {account.address}
          </div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setReplyOpen(true)}>
          <Reply /> <span>Répondre</span>
        </button>
      </div>

      <div className="mail-detail-body">
        <div className="mail-detail-meta">
          <Avatar initials={mail.fromName.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="fs-sm fw-600">{mail.fromName}</div>
            <div className="fs-xs text-3 truncate">{mail.fromEmail} · pour {mail.to.join(', ')}</div>
          </div>
          <div className="fs-xs text-3">{fmtDate(mail.receivedAt)} · {fmtTime(mail.receivedAt)}</div>
        </div>

        {mail.hasAttachments && (
          <div className="row gap-2" style={{ marginBottom: 16 }}>
            <Tag><Paperclip style={{ width: 11, height: 11 }} /> 1 pièce jointe</Tag>
          </div>
        )}

        <div className="mail-detail-text">
          {mail.body.split('\n').map((line, i) => (
            <p key={i}>{line || '\u00A0'}</p>
          ))}
        </div>
      </div>

      {/* Inline reply */}
      <AnimatePresence>
        {replyOpen && (
          <motion.div
            className="mail-reply"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="mail-reply-head">
              <span className="fs-xs uppercase fw-600 text-3">
                Répondre depuis <strong style={{ color: account.ownerColor }}>{account.address}</strong>
              </span>
              <span className="grow" />
              <span className="fs-xs text-3">
                Signature : <strong style={{ color: 'var(--text-1)' }}>{user?.name}</strong>
              </span>
            </div>
            <textarea
              className="textarea"
              autoFocus
              rows={6}
              placeholder="Tapez votre réponse…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div className="row gap-2" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
              <button className="btn btn-ghost" onClick={() => { setReplyOpen(false); setReplyText(''); }}>
                Annuler
              </button>
              <button className="btn btn-primary" disabled={!replyText.trim()} onClick={submitReply}>
                <Send /> <span>Envoyer</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ════════════════════════════════════════════════ */
/*  Compose modal                                    */
/* ════════════════════════════════════════════════ */
function ComposeModal({
  open, accounts, defaultAccountId, user, onClose, onSend,
}: {
  open: boolean;
  accounts: MailAccount[];
  defaultAccountId?: string;
  user: ReturnType<typeof getCurrentUser>;
  onClose: () => void;
  onSend: (payload: Omit<Mail, 'id' | 'folder' | 'read' | 'starred' | 'receivedAt' | 'threadId' | 'preview'>) => void;
}) {
  const [accountId, setAccountId] = useState(defaultAccountId || accounts[0]?.id);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => { if (open) { setAccountId(defaultAccountId || accounts[0]?.id); setTo(''); setSubject(''); setBody(''); } }, [open, defaultAccountId, accounts]);

  const acc = accounts.find((a) => a.id === accountId);
  const valid = !!acc && to.trim() && subject.trim() && body.trim();

  const submit = () => {
    if (!valid || !acc) return;
    onSend({
      accountId: acc.id,
      fromName: user?.name || '',
      fromEmail: acc.address,
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      subject: subject.trim(),
      body: body.trim(),
      authorEmail: user?.email,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouveau message"
      maxWidth={620}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={!valid} onClick={submit}>
            <Send /> <span>Envoyer</span>
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="field">
          <label className="field-label">Envoyer depuis</label>
          <select className="select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.ownerName} — {a.address}</option>
            ))}
          </select>
          <div className="field-help">
            Signature automatique : <strong>{user?.name}</strong> ajouté en bas du message.
          </div>
        </div>
        <div className="field">
          <label className="field-label">Destinataire(s)</label>
          <input className="input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="contact@exemple.com, ..." />
        </div>
        <div className="field">
          <label className="field-label">Objet</label>
          <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet du message" />
        </div>
        <div className="field">
          <label className="field-label">Message</label>
          <textarea className="textarea" rows={8} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tapez votre message…" />
        </div>
      </div>
    </Modal>
  );
}

/* ════════════════════════════════════════════════ */
/*  Settings — IMAP/SMTP per account                 */
/* ════════════════════════════════════════════════ */
function SettingsPane({
  accounts, onChange,
}: {
  accounts: MailAccount[];
  onChange: (a: MailAccount[]) => void;
}) {
  const [editing, setEditing] = useState<MailAccount | null>(null);

  const update = async (a: MailAccount, password?: string) => {
    // Optimistic update
    onChange(accounts.map((x) => (x.id === a.id ? a : x)));
    setEditing(null);
    // Persist to Supabase
    try {
      await updateMailAccount(a, password);
    } catch (e) {
      console.error('[mail account update]', e);
      alert('Erreur lors de la sauvegarde du compte mail.');
    }
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: 18, alignItems: 'flex-start' }}>
        <div>
          <div className="fs-md fw-600">Boîtes mail des founders</div>
          <div className="fs-sm text-2" style={{ marginTop: 2, maxWidth: 540, lineHeight: 1.55 }}>
            Configurez chaque boîte en IMAP (réception) et SMTP (envoi). En tant qu'admin,
            vous avez accès à toutes les boîtes — c'est le mode partagé entre founders.
          </div>
        </div>
      </div>

      <div className="col gap-3">
        {accounts.map((a) => (
          <motion.div
            key={a.id}
            layout
            className="auto-card"
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="auto-card-icon" style={{ background: a.ownerColor + '22', color: a.ownerColor }}>
              {a.ownerInitials}
            </div>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="auto-card-name">{a.ownerName}</div>
                  <div className="auto-card-trig">{a.address}</div>
                </div>
                {a.connected ? (
                  <Tag variant="success" dot>Connecté</Tag>
                ) : (
                  <Tag variant="warning" dot>Non configuré</Tag>
                )}
                <button className="btn btn-sm" onClick={() => setEditing(a)}>
                  <Settings /> <span>Configurer</span>
                </button>
              </div>
              {a.connected && (
                <div className="auto-card-stats">
                  <span className="row gap-1"><Server style={{ width: 11, height: 11 }} /> {a.imapHost}:{a.imapPort}</span>
                  <span>·</span>
                  <span>SMTP {a.smtpHost}:{a.smtpPort}</span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <AccountForm
        open={!!editing}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={update}
      />
    </div>
  );
}

function AccountForm({
  open, initial, onClose, onSave,
}: {
  open: boolean;
  initial: MailAccount | null;
  onClose: () => void;
  onSave: (a: MailAccount, password?: string) => void;
}) {
  const [a, setA] = useState<MailAccount | null>(initial);
  const [pw, setPw] = useState('');

  useEffect(() => { if (initial) { setA(initial); setPw(''); } }, [initial]);

  if (!a) return null;

  const valid = a.imapHost && a.smtpHost && a.username && (a.connected || pw);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Configurer · ${a.ownerName}`}
      maxWidth={620}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
          {a.connected && (
            <button
              className="btn btn-danger"
              onClick={() => onSave({ ...a, connected: false, connectedAt: null })}
            >
              Déconnecter
            </button>
          )}
          <button
            className="btn btn-primary"
            disabled={!valid}
            onClick={() => onSave({ ...a, connected: true, connectedAt: new Date().toISOString() }, pw || undefined)}
          >
            <Check /> <span>Tester & enregistrer</span>
          </button>
        </>
      }
    >
      <div className="col gap-4">
        <div className="card card-pad" style={{ background: 'var(--bg-elev)' }}>
          <div className="row gap-3">
            <Avatar initials={a.ownerInitials} />
            <div>
              <div className="fs-sm fw-600">{a.ownerName}</div>
              <div className="fs-xs text-3">{a.ownerEmail}</div>
            </div>
          </div>
        </div>

        <div className="field">
          <label className="field-label">Adresse mail (compte)</label>
          <input className="input" value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} />
        </div>

        {/* IMAP */}
        <div>
          <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 10, letterSpacing: 0.12 }}>
            IMAP — réception
          </div>
          <div className="field-row">
            <div className="field">
              <label className="field-label">Serveur IMAP</label>
              <input className="input" value={a.imapHost} onChange={(e) => setA({ ...a, imapHost: e.target.value })} placeholder="imap.exemple.com" />
            </div>
            <div className="field">
              <label className="field-label">Port</label>
              <input className="input tabular" type="number" value={a.imapPort} onChange={(e) => setA({ ...a, imapPort: parseInt(e.target.value) || 993 })} />
            </div>
          </div>
          <label className="checkbox" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={a.imapSsl} onChange={(e) => setA({ ...a, imapSsl: e.target.checked })} />
            <span className="checkbox-box" />
            <span>SSL/TLS</span>
          </label>
        </div>

        {/* SMTP */}
        <div>
          <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 10, letterSpacing: 0.12 }}>
            SMTP — envoi
          </div>
          <div className="field-row">
            <div className="field">
              <label className="field-label">Serveur SMTP</label>
              <input className="input" value={a.smtpHost} onChange={(e) => setA({ ...a, smtpHost: e.target.value })} placeholder="smtp.exemple.com" />
            </div>
            <div className="field">
              <label className="field-label">Port</label>
              <input className="input tabular" type="number" value={a.smtpPort} onChange={(e) => setA({ ...a, smtpPort: parseInt(e.target.value) || 587 })} />
            </div>
          </div>
          <label className="checkbox" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={a.smtpSsl} onChange={(e) => setA({ ...a, smtpSsl: e.target.checked })} />
            <span className="checkbox-box" />
            <span>SSL/STARTTLS</span>
          </label>
        </div>

        {/* Auth */}
        <div>
          <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 10, letterSpacing: 0.12 }}>
            Authentification
          </div>
          <div className="field-row">
            <div className="field">
              <label className="field-label">Identifiant</label>
              <input className="input" value={a.username} onChange={(e) => setA({ ...a, username: e.target.value })} placeholder={a.address} />
            </div>
            <div className="field">
              <label className="field-label">Mot de passe {a.connected && <span className="text-3">(laisser vide pour conserver)</span>}</label>
              <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
            </div>
          </div>
          <div className="fs-xs text-3" style={{ marginTop: 6, lineHeight: 1.55 }}>
            Le mot de passe n'est jamais stocké côté navigateur — il sera chiffré côté serveur lors du déploiement.
          </div>
        </div>
      </div>
    </Modal>
  );
}
