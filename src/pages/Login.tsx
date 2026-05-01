import { motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { login } from '../lib/auth';
import { navigate } from '../lib/router';
import { LogoLockup, ThemeToggle } from '../components/ui';
import { AtSign, Lock, ArrowRight } from '../icons';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    setTimeout(() => {
      const u = login(email, password);
      if (!u) {
        setErr('Email ou mot de passe incorrect.');
        setLoading(false);
        return;
      }
      navigate(u.role === 'founder' ? '/founder' : '/commercial');
    }, 280);
  };

  return (
    <div className="login-wrap">
      <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 2 }}>
        <ThemeToggle />
      </div>

      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="login-head" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <LogoLockup size="lg" />
          </div>
          <div className="login-title">Bon retour.</div>
          <div className="login-sub">Connectez-vous à votre espace.</div>
        </div>

        <form className="login-form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label className="field-label">Email</label>
            <div className="input-wrap">
              <span className="input-icon"><AtSign /></span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@solaire.com"
                autoComplete="username"
                autoFocus
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Mot de passe</label>
            <div className="input-wrap">
              <span className="input-icon"><Lock /></span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
          </div>

          {err && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="field-error"
              role="alert"
            >
              {err}
            </motion.div>
          )}

          <motion.button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            whileTap={{ scale: 0.98 }}
            disabled={loading}
          >
            <span>{loading ? 'Connexion…' : 'Se connecter'}</span>
            {!loading && <ArrowRight />}
          </motion.button>

          <div className="login-hint">
            <strong>Comptes démo · mot de passe : demo1234</strong><br />
            Founders : sane / matheo / clement / hugo @solaire.com<br />
            Commerciaux : lucas / sarah @solaire.com
          </div>
        </form>
      </motion.div>
    </div>
  );
}
