/* Async data layer.
   First tries Supabase. Falls back to localStorage if Supabase is unreachable
   (e.g. table not migrated yet, no network).
*/

import type { Contact } from './types';
import {
  sbSelect, sbInsert, sbUpdate, sbDelete, isSupabaseReady,
} from './supabase';
import {
  loadClients as lsLoadClients,
  saveClients as lsSaveClients,
  loadSuppliers as lsLoadSuppliers,
  saveSuppliers as lsSaveSuppliers,
} from './data';

/* ─────────────── Contacts ─────────────── */
export async function fetchContacts(kind: 'client' | 'supplier'): Promise<Contact[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('contacts', `kind=eq.${kind}&order=created_at.desc`);
      return rows.map(rowToContact);
    } catch (e) {
      console.warn('[db] fetchContacts fallback to localStorage:', e);
    }
  }
  return kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
}

export async function upsertContact(c: Contact, kind: 'client' | 'supplier'): Promise<Contact> {
  if (await isSupabaseReady()) {
    try {
      // Map app Contact → DB row (omit id if empty for INSERT)
      const row: any = {
        kind,
        societe: c.societe || '',
        prenom: c.prenom || '',
        nom: c.nom || '',
        poste: c.poste || '',
        email: c.email || '',
        tel: c.tel || '',
        pays: c.pays || '',
        langue: c.langue || '',
        statut: c.statut || 'À qualifier',
        priorite: c.priorite || 'Normale',
        categorie: c.categorie || null,
        notes: c.notes || '',
        updated_at: new Date().toISOString(),
      };
      const isExistingDb = !!c.id && c.id.length === 36 && c.id.includes('-');
      let result: any[];
      if (isExistingDb) {
        result = await sbUpdate<any>('contacts', `id=eq.${c.id}`, row);
      } else {
        // Generate new — Supabase will assign UUID
        result = await sbInsert<any>('contacts', row);
      }
      if (!result?.length) throw new Error('No row returned');
      return rowToContact(result[0]);
    } catch (e) {
      console.warn('[db] upsertContact fallback to localStorage:', e);
    }
  }
  // localStorage fallback
  const list = kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
  const id = c.id || (kind === 'client' ? 'c' : 's') + Date.now();
  const next: Contact = { ...c, id };
  const updated = c.id ? list.map((x) => (x.id === c.id ? next : x)) : [next, ...list];
  if (kind === 'client') lsSaveClients(updated); else lsSaveSuppliers(updated);
  return next;
}

export async function deleteContact(id: string, kind: 'client' | 'supplier'): Promise<void> {
  if (await isSupabaseReady()) {
    try {
      await sbDelete('contacts', `id=eq.${id}`);
      return;
    } catch (e) {
      console.warn('[db] deleteContact fallback to localStorage:', e);
    }
  }
  const list = kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
  const next = list.filter((x) => x.id !== id);
  if (kind === 'client') lsSaveClients(next); else lsSaveSuppliers(next);
}

/* ─────────────── Mappers ─────────────── */
function rowToContact(r: any): Contact {
  return {
    id: r.id,
    societe: r.societe || '',
    prenom: r.prenom || '',
    nom: r.nom || '',
    poste: r.poste || '',
    email: r.email || '',
    tel: r.tel || '',
    pays: r.pays || '',
    langue: r.langue || '',
    statut: r.statut || 'À qualifier',
    priorite: r.priorite || 'Normale',
    categorie: r.categorie || undefined,
    notes: r.notes || '',
  };
}
