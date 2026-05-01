import { useEffect, useState } from 'react';
import { Sidebar, Topbar, type NavGroup } from '../components/Shell';
import { BottomNav, type BNavItem, type BNavSheetItem } from '../components/BottomNav';
import { getCurrentUser } from '../lib/auth';
import { navigate } from '../lib/router';
import {
  LayoutDashboard, Target, CheckSquare, Calendar as CalIcon, Users as UsersIcon,
  Building, Receipt, Wallet, Calculator as CalcIcon, Briefcase, WhatsApp as WhatsAppIcon, Mail as MailIcon,
} from '../icons';
import Overview from '../views/Overview';
import Invoices from '../views/Invoices';
import Budget from '../views/Budget';
import Recruitment from '../views/Recruitment';
import WhatsAppView from '../views/WhatsApp';
import MailView from '../views/Mail';
import { Tasks, CalendarView, Clients, Suppliers, Objectives, CalculatorView } from '../views/Misc';
import { loadCandidates, loadInvoices, TASKS } from '../lib/data';
import { loadConvs } from '../lib/whatsapp';
import { loadMails, totalUnread } from '../lib/mail';

const VIEW_TITLES: Record<string, string> = {
  overview: 'Dashboard',
  objectives: 'Objectifs',
  tasks: 'Tâches',
  calendar: 'Calendrier',
  clients: 'Clients',
  suppliers: 'Fournisseurs',
  invoices: 'Facturation',
  budget: 'Budget',
  calculator: 'Calculateur',
  recrutement: 'Recrutement',
  whatsapp: 'WhatsApp',
  mail: 'Messagerie',
};

export default function DashboardFounder() {
  const user = getCurrentUser();
  const [view, setView] = useState('overview');

  useEffect(() => {
    if (!user || user.role !== 'founder') navigate('/');
  }, [user]);
  if (!user) return null;

  const candidatesCount = loadCandidates().filter((c) => c.stage === 'nouveau').length;
  const invoicesPending = loadInvoices().filter((i) => !i.archived && i.statut !== 'payée').length;
  const tasksOpen = TASKS.filter((t) => t.statut !== 'complété').length;
  const waUnread = loadConvs().reduce((s, c) => s + c.unread, 0);
  const mailUnread = totalUnread(loadMails());

  // Desktop: full sidebar groups
  const groups: NavGroup[] = [
    {
      title: 'Principal',
      items: [
        { key: 'overview',   label: 'Dashboard',  icon: <LayoutDashboard /> },
        { key: 'objectives', label: 'Objectifs',  icon: <Target /> },
        { key: 'tasks',      label: 'Tâches',     icon: <CheckSquare />, count: tasksOpen },
        { key: 'calendar',   label: 'Calendrier', icon: <CalIcon /> },
      ],
    },
    {
      title: 'CRM',
      items: [
        { key: 'clients',   label: 'Clients',      icon: <UsersIcon /> },
        { key: 'suppliers', label: 'Fournisseurs', icon: <Building /> },
      ],
    },
    {
      title: 'Finance',
      items: [
        { key: 'invoices',   label: 'Facturation',  icon: <Receipt />, count: invoicesPending },
        { key: 'budget',     label: 'Budget',       icon: <Wallet /> },
        { key: 'calculator', label: 'Calculateur',  icon: <CalcIcon /> },
      ],
    },
    {
      title: 'Équipe',
      items: [
        { key: 'recrutement', label: 'Recrutement', icon: <Briefcase />, count: candidatesCount || undefined },
      ],
    },
    {
      title: 'Communication',
      items: [
        { key: 'whatsapp', label: 'WhatsApp',   icon: <WhatsAppIcon />, count: waUnread || undefined },
        { key: 'mail',     label: 'Messagerie', icon: <MailIcon />,     count: mailUnread || undefined },
      ],
    },
  ];

  // Mobile: 4 most-used + "Plus" sheet
  const bnavItems: BNavItem[] = [
    { key: 'overview', label: 'Accueil',   icon: <LayoutDashboard /> },
    { key: 'tasks',    label: 'Tâches',    icon: <CheckSquare />, count: tasksOpen },
    { key: 'whatsapp', label: 'WhatsApp',  icon: <WhatsAppIcon />, count: waUnread },
    { key: 'invoices', label: 'Factures',  icon: <Receipt />, count: invoicesPending },
  ];

  const bnavSheet: BNavSheetItem[] = [
    { group: 'Principal',     key: 'objectives',  label: 'Objectifs',   icon: <Target /> },
    { group: 'Principal',     key: 'calendar',    label: 'Calendrier',  icon: <CalIcon /> },
    { group: 'CRM',           key: 'clients',     label: 'Clients',     icon: <UsersIcon /> },
    { group: 'CRM',           key: 'suppliers',   label: 'Fourniss.',   icon: <Building /> },
    { group: 'Finance',       key: 'budget',      label: 'Budget',      icon: <Wallet /> },
    { group: 'Finance',       key: 'calculator',  label: 'Calcul.',     icon: <CalcIcon /> },
    { group: 'Équipe',        key: 'recrutement', label: 'Recrutement', icon: <Briefcase />, count: candidatesCount || undefined },
    { group: 'Communication', key: 'mail',        label: 'Mail',        icon: <MailIcon />, count: mailUnread || undefined },
  ];

  const renderView = () => {
    switch (view) {
      case 'overview':    return <Overview />;
      case 'objectives':  return <Objectives />;
      case 'tasks':       return <Tasks />;
      case 'calendar':    return <CalendarView />;
      case 'clients':     return <Clients />;
      case 'suppliers':   return <Suppliers />;
      case 'invoices':    return <Invoices />;
      case 'budget':      return <Budget />;
      case 'calculator':  return <CalculatorView />;
      case 'recrutement': return <Recruitment />;
      case 'whatsapp':    return <WhatsAppView />;
      case 'mail':        return <MailView />;
      default: return null;
    }
  };

  return (
    <div className="app">
      <Sidebar user={user} groups={groups} active={view} onSelect={setView} />
      <div className="main">
        <Topbar title={VIEW_TITLES[view] || ''} />
        <div className="content">
          <div className="content-inner">
            <div key={view}>{renderView()}</div>
          </div>
        </div>
      </div>
      <BottomNav items={bnavItems} sheet={bnavSheet} active={view} onSelect={setView} />
    </div>
  );
}
