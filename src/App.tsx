import { useEffect } from 'react';
import { ThemeProvider } from './lib/theme';
import { useRoute, navigate } from './lib/router';
import { getCurrentUser } from './lib/auth';
import Login from './pages/Login';
import DashboardFounder from './pages/DashboardFounder';
import DashboardCommercial from './pages/DashboardCommercial';
import Apply from './pages/Apply';
import Recrutement from './pages/Recrutement';

function Router() {
  const route = useRoute();

  // Default redirect when route is empty
  useEffect(() => {
    if (route === '' || route === '/') {
      const u = getCurrentUser();
      if (u) navigate(u.role === 'founder' ? '/founder' : '/commercial');
    }
  }, [route]);

  if (route.startsWith('/founder'))     return <DashboardFounder />;
  if (route.startsWith('/commercial'))  return <DashboardCommercial />;
  if (route.startsWith('/apply'))       return <Apply />;
  if (route.startsWith('/recrutement')) return <Recrutement />;
  return <Login />;
}

export default function App() {
  return (
    <ThemeProvider>
      <Router />
    </ThemeProvider>
  );
}
