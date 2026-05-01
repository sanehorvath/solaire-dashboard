import type { User, Login } from './types';

export const LOGINS: Record<string, Login> = {
  'sane@solaire.com':    { email: 'sane@solaire.com',    password: 'demo1234', role: 'founder',    name: 'Sane',    initials: 'SA' },
  'matheo@solaire.com':  { email: 'matheo@solaire.com',  password: 'demo1234', role: 'founder',    name: 'Mathéo',  initials: 'MA' },
  'clement@solaire.com': { email: 'clement@solaire.com', password: 'demo1234', role: 'founder',    name: 'Clément', initials: 'CL' },
  'hugo@solaire.com':    { email: 'hugo@solaire.com',    password: 'demo1234', role: 'founder',    name: 'Hugo',    initials: 'HU' },
  'lucas@solaire.com':   { email: 'lucas@solaire.com',   password: 'demo1234', role: 'commercial', name: 'Lucas',   initials: 'LU' },
  'sarah@solaire.com':   { email: 'sarah@solaire.com',   password: 'demo1234', role: 'commercial', name: 'Sarah',   initials: 'SA' },
};

const KEY = 'solaire_user';

export function login(email: string, password: string): User | null {
  const e = email.trim().toLowerCase();
  const u = LOGINS[e];
  if (!u || u.password !== password) return null;
  const user: User = { email: u.email, name: u.name, initials: u.initials, role: u.role };
  sessionStorage.setItem(KEY, JSON.stringify(user));
  return user;
}

export function getCurrentUser(): User | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function logout() {
  sessionStorage.removeItem(KEY);
}
