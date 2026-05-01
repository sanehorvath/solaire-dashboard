import type {
  Contact, BudgetPoste, Invoice, Task, Appointment, Objective, Candidate,
} from './types';

export const SUPPLIERS: Contact[] = [
  { id: 's1',  prenom: 'Sittidej', nom: 'Somprakit',  societe: 'B.T. Spaceship',              poste: 'Sales & Marketing Director',   email: '—',                            tel: '+66 82 229 4646', pays: 'Bangkok, TH',   langue: 'TH/EN', statut: 'Actif',       priorite: 'Haute',   categorie: 'ODM & Manufacturing',     notes: 'ODM Bangkok principal. Devis reçu 9 avr. Réunion confirmée 8 avr.' },
  { id: 's2',  prenom: 'Renna',    nom: 'A.',         societe: 'Aquatonale FZC',              poste: 'Sales Manager',                email: 'sales@aquatonale.ae',          tel: '—',               pays: 'Sharjah, UAE',  langue: 'EN/AR', statut: 'Actif',       priorite: 'Haute',   categorie: 'ODM & Manufacturing',     notes: 'Devis SCL091025 — Sun Water SPF50 120ml / 9.38 AED. MOQ 1,250.' },
  { id: 's3',  prenom: 'Kalea',    nom: '—',          societe: 'Guangzhou Youthtour Plastic', poste: 'Account Manager',              email: '—',                            tel: '+86 186 6398 2276',pays: 'Guangzhou, CN', langue: 'EN/ZH', statut: 'Actif',       priorite: 'Haute',   categorie: 'Packaging & Équipement',  notes: 'Flacons packaging principal. Confirmé fournisseur hero SKU.' },
  { id: 's4',  prenom: 'Mint',     nom: 'Pimwika K.', societe: 'A.Best Inter Products',       poste: '—',                            email: '—',                            tel: '—',               pays: 'Bangkok, TH',   langue: 'TH',    statut: 'Froid',       priorite: 'Normale', categorie: 'Packaging & Équipement',  notes: 'Non retenu pour hero SKU.' },
  { id: 's5',  prenom: 'Meng',     nom: 'Wang',       societe: 'TCN / Changsha Zhonggu',      poste: 'Account Manager',              email: '—',                            tel: '—',               pays: 'Changsha, CN',  langue: 'EN/ZH', statut: 'Actif',       priorite: 'Haute',   categorie: 'Packaging & Équipement',  notes: 'Contrat CZG-WXS-2603-0095-WM. MOQ 50 unités. Exclusivité Art.7.1.' },
  { id: 's6',  prenom: 'Dan',      nom: '—',          societe: 'UV Equipment Specialist',     poste: 'Partenaire technologique',     email: '—',                            tel: '—',               pays: '—',             langue: 'EN',    statut: 'Actif',       priorite: 'Haute',   categorie: 'Packaging & Équipement',  notes: 'Partenaire tech kiosques UV Reveal.' },
  { id: 's9',  prenom: 'Paul',     nom: 'Ashburn',    societe: 'HLB Thailand',                poste: 'Partner',                      email: 'paul.a@hlbthailand.com',       tel: '+66 81 499 5707', pays: 'Bangkok, TH',   langue: 'EN',    statut: 'Actif',       priorite: 'Haute',   categorie: 'Legal & Corporate',       notes: 'Conseil corporate BOI Thailand.' },
  { id: 's10', prenom: 'Wimontri', nom: 'Kaewprachum',societe: 'FRANK Legal & Tax Ltd.',      poste: 'Secretary',                    email: 'porramutt@franklegaltax.com',  tel: '+66 2 026 3284',  pays: 'Bangkok, TH',   langue: 'TH/EN', statut: 'Actif',       priorite: 'Haute',   categorie: 'Legal & Corporate',       notes: 'Entité BOI Bangkok. Réunion confirmée 9 avr.' },
];

export const CLIENT_CATEGORIES = [
  'Hôtel & Resort',
  'Beach Club',
  'Spa & Wellness',
  'Distributeur',
  'Mall & Retail',
  'Restaurant & Café',
  'Autre',
] as const;

export const SUPPLIER_CATEGORIES = [
  'ODM & Manufacturing',
  'Packaging & Équipement',
  'Legal & Corporate',
  'Logistics & Shipping',
  'Marketing & Branding',
  'Autre',
] as const;

export const CLIENTS: Contact[] = [
  { id: 'c1', prenom: 'Lewis', nom: '—', societe: 'Un Hour',              poste: 'CEO',              email: '—',                     tel: '+44 7402 262171', pays: 'Bangkok, TH', langue: 'EN', statut: 'À qualifier', priorite: 'Normale', categorie: 'Restaurant & Café', notes: 'Propriétaire café branché Bangkok. Idéal pour workshop.' },
  { id: 'c2', prenom: '—',     nom: '—', societe: 'Hôtel Pouquet Paris',  poste: 'Directeur Spa',    email: 'spa@hotel-pouquet.com', tel: '—',               pays: 'Paris, FR',   langue: 'FR', statut: 'Actif',       priorite: 'Haute',   categorie: 'Hôtel & Resort',     notes: 'Destination pilote Helios. Déploiement confirmé Q2 2025.' },
  { id: 'c3', prenom: '—',     nom: '—', societe: 'Four Seasons Bangkok', poste: 'Wellness Manager', email: '—',                     tel: '—',               pays: 'Bangkok, TH', langue: 'EN', statut: 'En approche', priorite: 'Haute',   categorie: 'Hôtel & Resort',     notes: 'Prospect haut de gamme Helios.' },
  { id: 'c4', prenom: '—',     nom: '—', societe: 'Rosewood Phuket',      poste: 'Spa Director',     email: '—',                     tel: '—',               pays: 'Phuket, TH',  langue: 'EN', statut: 'En approche', priorite: 'Normale', categorie: 'Hôtel & Resort',     notes: 'Piste Helios resort luxe.' },
  { id: 'c5', prenom: '—',     nom: '—', societe: 'Potato Head Bali',     poste: 'F&B Director',     email: '—',                     tel: '—',               pays: 'Bali, ID',    langue: 'EN', statut: 'À qualifier', priorite: 'Haute',   categorie: 'Beach Club',         notes: 'Beach club emblématique Seminyak. À approcher Q2.' },
  { id: 'c6', prenom: '—',     nom: '—', societe: 'Siam Paragon',         poste: 'Retail Manager',   email: '—',                     tel: '—',               pays: 'Bangkok, TH', langue: 'EN', statut: 'En approche', priorite: 'Normale', categorie: 'Mall & Retail',      notes: 'Mall premium Bangkok. Piste corner pop-up.' },
];

export const BUDGET_POSTES: BudgetPoste[] = [
  { id: 'b1',  tranche: 'T1', categorie: 'Développement produit', label: 'Formulation & R&D ODM',        budget: 15000 },
  { id: 'b2',  tranche: 'T1', categorie: 'Développement produit', label: 'Packaging & flacons proto',    budget: 8000  },
  { id: 'b3',  tranche: 'T1', categorie: 'Développement produit', label: 'Tests & certification SPF',    budget: 5000  },
  { id: 'b4',  tranche: 'T1', categorie: 'Machine Helios',        label: 'Développement machine TCN',    budget: 20000 },
  { id: 'b5',  tranche: 'T1', categorie: 'Machine Helios',        label: 'Prototype kiosque UV',         budget: 12000 },
  { id: 'b6',  tranche: 'T1', categorie: 'Structuration',         label: 'Frais juridiques & BOI',       budget: 8000  },
  { id: 'b7',  tranche: 'T1', categorie: 'Structuration',         label: 'Comptabilité & audit',         budget: 3000  },
  { id: 'b8',  tranche: 'T1', categorie: 'Marketing',             label: 'Branding & identité',          budget: 5000  },
  { id: 'b9',  tranche: 'T2', categorie: 'Production',            label: 'Première production ODM',      budget: 30000 },
  { id: 'b10', tranche: 'T2', categorie: 'Production',            label: 'Packaging série 1',            budget: 10000 },
  { id: 'b11', tranche: 'T2', categorie: 'Machine Helios',        label: 'Fabrication série 0 (x5)',     budget: 25000 },
  { id: 'b12', tranche: 'T2', categorie: 'Distribution',          label: 'Logistique & fret',            budget: 8000  },
  { id: 'b13', tranche: 'T2', categorie: 'Marketing',             label: 'Lancement & activation',       budget: 15000 },
  { id: 'b14', tranche: 'T3', categorie: 'Production',            label: 'Production scale-up',          budget: 80000 },
  { id: 'b15', tranche: 'T3', categorie: 'Machine Helios',        label: 'Série 1 (x20 machines)',       budget: 60000 },
  { id: 'b16', tranche: 'T3', categorie: 'Distribution',          label: 'Expansion ASEAN',              budget: 20000 },
];

export const INVOICES: Invoice[] = [
  { id: 'inv1', ref: 'FAC-2025-001', sid: 's1',  fournisseur: 'B.T. Spaceship',         pid: 'b1', poste: 'Formulation & R&D ODM',     montant: 9500,  date: '2025-02-15', echeance: '2025-03-15', statut: 'payée',     description: 'Formulation Sun Water SPF50 — proto batch', archived: false },
  { id: 'inv2', ref: 'FAC-2025-002', sid: 's5',  fournisseur: 'TCN / Changsha Zhonggu', pid: 'b4', poste: 'Développement machine TCN',  montant: 10000, date: '2025-03-01', echeance: '2025-04-01', statut: 'en cours',  description: 'Acompte 30% développement machine Helios',  archived: false },
  { id: 'inv3', ref: 'FAC-2025-003', sid: 's10', fournisseur: 'FRANK Legal & Tax',      pid: 'b6', poste: 'Frais juridiques & BOI',     montant: 3500,  date: '2025-03-10', echeance: '2025-04-10', statut: 'payée',     description: 'Structuration entité BOI + frais dossier',  archived: false },
  { id: 'inv4', ref: 'FAC-2025-004', sid: 's3',  fournisseur: 'Guangzhou Youthtour',    pid: 'b2', poste: 'Packaging & flacons proto',  montant: 4200,  date: '2025-03-20', echeance: '2025-04-20', statut: 'en retard', description: 'Échantillons flacons 120ml — 500 unités',    archived: false },
  { id: 'inv5', ref: 'FAC-2025-005', sid: 's9',  fournisseur: 'HLB Thailand',           pid: 'b7', poste: 'Comptabilité & audit',       montant: 1800,  date: '2025-04-01', echeance: '2025-05-01', statut: 'en cours',  description: 'Audit comptable Q1 2025',                   archived: false },
  { id: 'inv6', ref: 'FAC-2025-006', sid: 's5',  fournisseur: 'TCN / Changsha Zhonggu', pid: 'b5', poste: 'Prototype kiosque UV',       montant: 7500,  date: '2025-04-10', echeance: '2025-05-10', statut: 'en cours',  description: 'Prototype kiosque UV enclosure v1',         archived: false },
];

export const TASKS: Task[] = [
  { id: 't1', titre: 'Finaliser devis B.T. Spaceship',     assignee: 'sane@solaire.com',    statut: 'en cours', priorite: 'haute',   due: '2025-04-25' },
  { id: 't2', titre: 'Relancer TCN sur prototype machine', assignee: 'matheo@solaire.com',  statut: 'en cours', priorite: 'haute',   due: '2025-04-20' },
  { id: 't3', titre: 'Réunion BOI avec FRANK Legal',       assignee: 'clement@solaire.com', statut: 'complété', priorite: 'haute',   due: '2025-04-09' },
  { id: 't4', titre: 'Sourcer flacons alternatifs Lumson', assignee: 'hugo@solaire.com',    statut: 'à faire',  priorite: 'normale', due: '2025-05-01' },
  { id: 't5', titre: 'Démo Helios — Hôtel Pouquet Paris',  assignee: 'lucas@solaire.com',   statut: 'à faire',  priorite: 'haute',   due: '2025-05-15' },
  { id: 't6', titre: 'Envoyer deck investisseurs',         assignee: 'sarah@solaire.com',   statut: 'en cours', priorite: 'normale', due: '2025-04-30' },
];

export const APPOINTMENTS: Appointment[] = [
  { id: 'a1', titre: 'Réunion HLB Thailand', date: '2025-04-22', heure: '10:00', lieu: 'Bangkok', assignee: 'clement@solaire.com' },
  { id: 'a2', titre: 'Call TCN — proto machine', date: '2025-04-24', heure: '14:00', lieu: 'Zoom', assignee: 'matheo@solaire.com' },
  { id: 'a3', titre: 'Démo Helios — Hôtel Pouquet', date: '2025-05-10', heure: '11:00', lieu: 'Paris', assignee: 'lucas@solaire.com' },
  { id: 'a4', titre: 'Visite usine B.T. Spaceship', date: '2025-04-30', heure: '09:00', lieu: 'Bangkok', assignee: 'sane@solaire.com' },
];

export const OBJECTIVES: Objective[] = [
  { id: 'o1', label: 'Valider 2 ODM partenaires H1',         progress: 60, tranche: 'T1', owner: 'Sane' },
  { id: 'o2', label: 'Prototype machine Helios livré',        progress: 40, tranche: 'T1', owner: 'Mathéo' },
  { id: 'o3', label: 'Structuration juridique BOI finalisée', progress: 80, tranche: 'T1', owner: 'Clément' },
  { id: 'o4', label: 'Première production ODM confirmée',     progress: 10, tranche: 'T2', owner: 'Sane' },
  { id: 'o5', label: '5 hôtels partenaires signés',           progress: 20, tranche: 'T2', owner: 'Lucas' },
];

export const CANDIDATES: Candidate[] = [
  { id: 'k1', name: 'Antoine Marchal',  email: 'antoine.m@gmail.com', whatsapp: '+66 89 123 4567', source: 'LinkedIn Jobs',  zones: ['Phuket', 'Samui'],   reseau: '5-10',  dispo: '20-30h',     commission: 'Oui',         message: 'Ex-directeur F&B Four Seasons. Réseau hôtellerie haut de gamme.', stage: 'entretien',   createdAt: '2025-04-12', fileName: 'CV_AntoineMarchal.pdf' },
  { id: 'k2', name: 'Camille Rivière',  email: 'camille.r@outlook.fr', whatsapp: '+33 6 78 23 09 11', source: 'Recommandation', zones: ['Bali'],            reseau: '10-15', dispo: 'Temps plein', commission: 'A discuter',   message: 'Sales senior wellness. Ouverte à mission long terme.',           stage: 'a_contacter', createdAt: '2025-04-15' },
  { id: 'k3', name: 'Nattapong Sirikul',email: 'nattapong@line.me',    whatsapp: '+66 81 555 7788',   source: 'Post organique', zones: ['Phuket', 'Pattaya'], reseau: '15+',   dispo: 'Flexible',    commission: 'Oui',         message: 'Local expert Thailand. Réseau resorts 5★ Phuket et Pattaya.',     stage: 'nouveau',     createdAt: '2025-04-18' },
  { id: 'k4', name: 'Léa Dubois',       email: 'lea.dubois@me.com',    whatsapp: '+33 7 12 34 56 78', source: 'Meta Ads',       zones: ['Samui'],           reseau: '0',     dispo: '10-20h',     commission: 'Non',         message: 'Junior, motivée. Cherche un fixe.',                                stage: 'refuse',      createdAt: '2025-04-08' },
  { id: 'k5', name: 'Thomas Brunet',    email: 'tbrunet@protonmail.com', whatsapp: '+66 64 992 1133', source: 'Chasse directe', zones: ['Phuket'],         reseau: '5-10',  dispo: 'Temps plein', commission: 'Oui',         message: 'Approché directement. CV solide, portfolio 8 hôtels Phuket.',     stage: 'embauche',    createdAt: '2025-04-05' },
];

/* ───── localStorage persistence helpers ───── */
const KEYS = {
  invoices: 'solaire_invoices',
  candidates: 'solaire_candidates',
  clients: 'solaire_clients_v2',     // bumped: added categorie + new entries
  suppliers: 'solaire_suppliers',
};

export function loadClients(): Contact[] {
  try {
    const raw = localStorage.getItem(KEYS.clients);
    if (raw) return JSON.parse(raw) as Contact[];
  } catch {}
  return CLIENTS;
}
export function saveClients(list: Contact[]) {
  localStorage.setItem(KEYS.clients, JSON.stringify(list));
}

export function loadSuppliers(): Contact[] {
  try {
    const raw = localStorage.getItem(KEYS.suppliers);
    if (raw) return JSON.parse(raw) as Contact[];
  } catch {}
  return SUPPLIERS;
}
export function saveSuppliers(list: Contact[]) {
  localStorage.setItem(KEYS.suppliers, JSON.stringify(list));
}

export function loadInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(KEYS.invoices);
    if (raw) return JSON.parse(raw) as Invoice[];
  } catch {}
  return INVOICES;
}
export function saveInvoices(list: Invoice[]) {
  localStorage.setItem(KEYS.invoices, JSON.stringify(list));
}

export function loadCandidates(): Candidate[] {
  try {
    const raw = localStorage.getItem(KEYS.candidates);
    if (raw) return JSON.parse(raw) as Candidate[];
  } catch {}
  return CANDIDATES;
}
export function saveCandidates(list: Candidate[]) {
  localStorage.setItem(KEYS.candidates, JSON.stringify(list));
}
