import { useEffect, useState } from 'react';
import { Sidebar, Topbar, type NavGroup } from '../components/Shell';
import { BottomNav, type BNavItem } from '../components/BottomNav';
import { getCurrentUser } from '../lib/auth';
import { navigate } from '../lib/router';
import { LayoutDashboard, CheckSquare, Calendar as CalIcon, Users as UsersIcon } from '../icons';
import Overview from '../views/Overview';
import { Tasks, CalendarView, Clients } from '../views/Misc';
import { TASKS } from '../lib/data';

const VIEW_TITLES: Record<string, string> = {
  overview: 'Dashboard',
  tasks: 'Mes tâches',
  calendar: 'Calendrier',
  clients: 'Clients',
};

export default function DashboardCommercial() {
  const user = getCurrentUser();
  const [view, setView] = useState('overview');

  useEffect(() => {
    if (!user || user.role !== 'commercial') navigate('/');
  }, [user]);
  if (!user) return null;

  const myTasks = TASKS.filter((t) => t.assignee === user.email && t.statut !== 'complété').length;

  const groups: NavGroup[] = [
    {
      title: 'Mon espace',
      items: [
        { key: 'overview', label: 'Dashboard',  icon: <LayoutDashboard /> },
        { key: 'tasks',    label: 'Mes tâches', icon: <CheckSquare />, count: myTasks },
        { key: 'calendar', label: 'Calendrier', icon: <CalIcon /> },
      ],
    },
    {
      title: 'CRM',
      items: [
        { key: 'clients', label: 'Clients', icon: <UsersIcon /> },
      ],
    },
  ];

  // Mobile bottom nav: 4 main items, no "Plus" sheet (small dashboard)
  const bnavItems: BNavItem[] = [
    { key: 'overview', label: 'Accueil',    icon: <LayoutDashboard /> },
    { key: 'tasks',    label: 'Tâches',     icon: <CheckSquare />, count: myTasks },
    { key: 'calendar', label: 'Agenda',     icon: <CalIcon /> },
    { key: 'clients',  label: 'Clients',    icon: <UsersIcon /> },
  ];

  const renderView = () => {
    switch (view) {
      case 'overview': return <Overview filter={{ assignee: user.email }} />;
      case 'tasks':    return <Tasks assignee={user.email} />;
      case 'calendar': return <CalendarView assignee={user.email} />;
      case 'clients':  return <Clients />;
      default: return null;
    }
  };

  return (
    <div className="app">
      <Sidebar user={user} groups={groups} active={view} onSelect={setView} />
      <div className="main">
        <Topbar title={VIEW_TITLES[view] || ''} />
        <div className="content">
          <div className="content-inner">{renderView()}</div>
        </div>
      </div>
      <BottomNav items={bnavItems} active={view} onSelect={setView} />
    </div>
  );
}
