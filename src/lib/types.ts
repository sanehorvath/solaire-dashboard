export type Role = 'founder' | 'commercial';

export interface User {
  email: string;
  name: string;
  initials: string;
  role: Role;
}

export interface Login {
  email: string;
  password: string;
  name: string;
  initials: string;
  role: Role;
}

export interface Contact {
  id: string;
  prenom: string;
  nom: string;
  societe: string;
  poste: string;
  email: string;
  tel: string;
  pays: string;
  langue: string;
  statut: string;
  priorite: string;
  categorie?: string;
  notes: string;
}

export interface BudgetPoste {
  id: string;
  tranche: 'T1' | 'T2' | 'T3';
  categorie: string;
  label: string;
  budget: number;
}

export type InvoiceStatut = 'payée' | 'en cours' | 'en retard';

export interface Invoice {
  id: string;
  ref: string;
  sid: string;
  fournisseur: string;
  pid: string;
  poste: string;
  montant: number;
  date: string;
  echeance: string;
  statut: InvoiceStatut;
  description: string;
  archived: boolean;
  fileName?: string;
  fileSize?: number;
}

export type TaskStatut = 'à faire' | 'en cours' | 'complété';

export interface Task {
  id: string;
  titre: string;
  assignee: string;
  statut: TaskStatut;
  priorite: 'haute' | 'normale';
  due: string;
}

export interface Appointment {
  id: string;
  titre: string;
  date: string;
  heure: string;
  lieu: string;
  assignee: string;
}

export interface Objective {
  id: string;
  label: string;
  progress: number;
  tranche: string;
  owner: string;
}

export type CandidateStage = 'nouveau' | 'a_contacter' | 'entretien' | 'embauche' | 'refuse';

export interface Candidate {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  source: string;
  zones: string[];
  reseau: string;
  dispo: string;
  commission: string;
  message: string;
  fileName?: string;
  stage: CandidateStage;
  createdAt: string;
}
