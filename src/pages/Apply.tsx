import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { Logo, ThemeToggle, DropZone, type DroppedFile } from '../components/ui';
import { Banknote, MapPin, HandshakeIcon, Rocket, ArrowRight, Check, Sparkles } from '../icons';
import { upsertCandidate } from '../lib/db';
import type { Candidate } from '../lib/types';
import { classNames } from '../lib/format';

const ZONES = ['Phuket', 'Koh Samui', 'Pattaya', 'Bali', 'Bangkok', 'Singapour'];
const SOURCES = ['LinkedIn Jobs', 'Post organique', 'Meta Ads', 'Recommandation', 'Chasse directe', 'Event', 'Autre'];
const RESEAU = [
  { v: '1-5',   l: '1 à 5 établissements' },
  { v: '5-10',  l: '5 à 10 établissements' },
  { v: '10-15', l: '10 à 15 établissements' },
  { v: '15+',   l: '15 et plus' },
  { v: '0',     l: 'Réseau à construire' },
];
const DISPOS = ['10-20h', '20-30h', 'Temps plein', 'Flexible'];

export default function Apply() {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [source, setSource] = useState('');
  const [zones, setZones] = useState<string[]>([]);
  const [reseau, setReseau] = useState('');
  const [dispo, setDispo] = useState('');
  const [commission, setCommission] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<DroppedFile[]>([]);

  const toggleZone = (z: string) => setZones((arr) => arr.includes(z) ? arr.filter((x) => x !== z) : [...arr, z]);

  const isStep1Valid = name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(email) && whatsapp.trim().length > 4 && source;
  const isStep2Valid = zones.length > 0 && reseau && dispo && commission;
  const isStep3Valid = message.trim().length >= 30;

  const submit = () => {
    if (!isStep3Valid) return;
    const c: Candidate = {
      id: 'k' + Date.now(),
      name: name.trim(),
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      source,
      zones,
      reseau,
      dispo,
      commission,
      message: message.trim(),
      fileName: files[0]?.name,
      stage: 'nouveau',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    upsertCandidate(c)
      .then(() => setSubmitted(true))
      .catch((e) => {
        console.error(e);
        // Even if save fails, still show success UI to candidate
        setSubmitted(true);
      });
  };

  if (submitted) {
    return (
      <div className="apply">
        <div style={{ position: 'absolute', top: 20, right: 20 }}><ThemeToggle /></div>
        <motion.div
          className="apply-inner"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          style={{ textAlign: 'center', paddingTop: 80 }}
        >
          <div style={{
            width: 64, height: 64, borderRadius: 999, background: 'var(--accent-soft)',
            color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Check style={{ width: 28, height: 28 }} />
          </div>
          <h1 className="apply-title" style={{ marginBottom: 14 }}>Candidature <em>envoyée</em>.</h1>
          <p className="apply-desc" style={{ margin: '0 auto', maxWidth: 480 }}>
            Merci pour votre intérêt. Notre équipe examinera votre dossier et reviendra vers vous dans les 48h.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="apply">
      <div style={{ position: 'absolute', top: 20, right: 20 }}><ThemeToggle /></div>

      <div className="apply-inner">
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div style={{ marginBottom: 36 }}><Logo sub="Helios Thailand" /></div>

          <div className="apply-head">
            <div className="apply-eyebrow"><Sparkles style={{ width: 12, height: 12 }} /> Poste ouvert</div>
            <h1 className="apply-title">Commercial terrain <em>Helios</em>.<br/>Thaïlande & ASEAN.</h1>
            <p className="apply-desc">
              Vous avez un réseau dans l'hôtellerie, les beach clubs ou les resorts haut de gamme&nbsp;?
              Rejoignez Solaire et déployez notre technologie de brumisation solaire dans les plus beaux établissements d'Asie du Sud-Est.
            </p>
          </div>

          <div className="apply-perks">
            <div className="apply-perk">
              <div className="apply-perk-icon"><Banknote /></div>
              <div><div className="apply-perk-label">Commission attractive</div><div className="apply-perk-sub">Rémunération à la performance</div></div>
            </div>
            <div className="apply-perk">
              <div className="apply-perk-icon"><MapPin /></div>
              <div><div className="apply-perk-label">Zones premium</div><div className="apply-perk-sub">Phuket, Samui, Pattaya, Bali</div></div>
            </div>
            <div className="apply-perk">
              <div className="apply-perk-icon"><HandshakeIcon /></div>
              <div><div className="apply-perk-label">Autonomie totale</div><div className="apply-perk-sub">Flexibilité, remote possible</div></div>
            </div>
            <div className="apply-perk">
              <div className="apply-perk-icon"><Rocket /></div>
              <div><div className="apply-perk-label">Projet en croissance</div><div className="apply-perk-sub">Lancement Q2 2025</div></div>
            </div>
          </div>
        </motion.div>

        {/* Stepper */}
        <div className="row gap-2" style={{ marginBottom: 24 }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="grow" style={{
              height: 4,
              borderRadius: 999,
              background: step >= n ? 'var(--accent)' : 'var(--bg-elev2)',
              transition: 'background 0.32s',
            }} />
          ))}
        </div>

        <div className="card card-pad">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="s1"
                className="apply-form"
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 6, letterSpacing: '0.12em' }}>
                  Étape 1 — Vos coordonnées
                </div>
                <div className="field-row">
                  <div className="field">
                    <label className="field-label">Prénom & Nom <span className="req">*</span></label>
                    <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jean Dupont" autoComplete="name" />
                  </div>
                  <div className="field">
                    <label className="field-label">WhatsApp <span className="req">*</span></label>
                    <input className="input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+66 XX XXX XXXX" autoComplete="tel" />
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">Email <span className="req">*</span></label>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.com" autoComplete="email" />
                </div>
                <div className="field">
                  <label className="field-label">Comment avez-vous connu ce poste ? <span className="req">*</span></label>
                  <select className="select" value={source} onChange={(e) => setSource(e.target.value)}>
                    <option value="">— Sélectionner —</option>
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="btn btn-primary" onClick={() => setStep(2)} disabled={!isStep1Valid}>
                    Étape suivante <ArrowRight />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="s2"
                className="apply-form"
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 6, letterSpacing: '0.12em' }}>
                  Étape 2 — Votre profil
                </div>

                <div className="field">
                  <label className="field-label">Zone(s) cible(s) <span className="req">*</span></label>
                  <div className="chip-group">
                    {ZONES.map((z) => (
                      <div key={z} className={classNames('chip', zones.includes(z) && 'active')} onClick={() => toggleZone(z)}>
                        {zones.includes(z) && <Check style={{ width: 12, height: 12 }} />}
                        <span>{z}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label className="field-label">Taille de votre réseau établissements <span className="req">*</span></label>
                  <select className="select" value={reseau} onChange={(e) => setReseau(e.target.value)}>
                    <option value="">— Sélectionner —</option>
                    {RESEAU.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label">Disponibilité hebdomadaire <span className="req">*</span></label>
                  <div className="chip-group">
                    {DISPOS.map((d) => (
                      <div key={d} className={classNames('chip', dispo === d && 'active')} onClick={() => setDispo(d)}>
                        {dispo === d && <Check style={{ width: 12, height: 12 }} />}
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label className="field-label">Commission only <span className="req">*</span></label>
                  <div className="chip-group">
                    {['Oui', 'À discuter', 'Non'].map((c) => (
                      <div key={c} className={classNames('chip', commission === c && 'active')} onClick={() => setCommission(c)}>
                        {commission === c && <Check style={{ width: 12, height: 12 }} />}
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  <button className="btn btn-ghost" onClick={() => setStep(1)}>← Retour</button>
                  <button className="btn btn-primary" onClick={() => setStep(3)} disabled={!isStep2Valid}>
                    Étape suivante <ArrowRight />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="s3"
                className="apply-form"
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="fs-xs uppercase fw-600 text-3" style={{ marginBottom: 6, letterSpacing: '0.12em' }}>
                  Étape 3 — Présentation
                </div>

                <div className="field">
                  <label className="field-label">Parlez-nous de vous <span className="req">*</span></label>
                  <textarea
                    className="textarea"
                    rows={6}
                    placeholder="Décrivez votre expérience dans l'hôtellerie, votre réseau, vos motivations pour rejoindre Solaire…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <div className="field-help">{message.length} / 30 caractères minimum</div>
                </div>

                <div className="field">
                  <label className="field-label">CV ou tout document pertinent</label>
                  <DropZone
                    files={files}
                    onFiles={(f) => setFiles(f.slice(0, 1))}
                    onRemove={() => setFiles([])}
                    accept=".pdf,.doc,.docx,image/*"
                    multiple={false}
                    hint="PDF, Word ou image — 10 MB max"
                  />
                </div>

                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  <button className="btn btn-ghost" onClick={() => setStep(2)}>← Retour</button>
                  <button className="btn btn-primary" onClick={submit} disabled={!isStep3Valid}>
                    Envoyer ma candidature <ArrowRight />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
