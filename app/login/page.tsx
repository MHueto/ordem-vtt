'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { database, errorMessage } from '@/lib/workspace';
import { loginEmail } from '@/lib/username';

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    Promise.resolve().then(() => {
      if (!active) return;
      const db = database();
      db.auth.getSession().then(({ data, error }) => {
        if (error) setError(errorMessage(error));
        else if (data.session) router.replace('/campaign/dashboard');
      }).catch(e => setError(errorMessage(e)));
      const { data } = db.auth.onAuthStateChange((_event, session) => {
        if (session) router.replace('/campaign/dashboard');
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }).catch(e => { if (active) setError(errorMessage(e)); });
    return () => { active = false; unsubscribe?.(); };
  }, [router]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = loginEmail(String(form.get('username')));
    const password = String(form.get('password'));
    setBusy(true); setError('');
    try {
      const db = database();
      const result = await db.auth.signInWithPassword({ email, password });
      if (result.error) {
        const text = result.error.message;
        throw new Error(/invalid login/i.test(text) ? 'Usuário ou senha incorretos.' : /rate limit/i.test(text) ? 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' : text)
      }
      if (result.data.session) router.replace('/campaign/dashboard');
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><section className="auth-story">
    <Link className="brand" href="/">ORDEM <span>VTT</span></Link>
    <p className="eyebrow">SEU ESPAÇO DE PREPARAÇÃO</p>
    <h1>A história começa<br />do seu lado da mesa.</h1>
    <p>Reúna personagens, organize os lugares e mantenha suas anotações por perto. Menos abas abertas, mais tempo para narrar.</p>
    <div className="auth-caption">CAMPANHAS · NPCs · LOCAIS · ANOTAÇÕES</div>
  </section><section className="auth-panel">
    <form onSubmit={submit} className="panel auth-form">
      <p className="eyebrow">ESCUDO DO MESTRE</p>
      <h2>Bem-vindo de volta</h2>
      <p className="muted">Entre para continuar preparando sua próxima sessão.</p>
      <label>Usuário<input name="username" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} /></label>
      <label>Senha<input name="password" type="password" required maxLength={128} autoComplete="current-password" /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Aguarde…' : 'Entrar'}</button>
    </form>
    <p className="hint">Suas anotações ficam disponíveis somente na sua conta.</p>
    <p className="hint"><Link href="/dados">Rolar dados sem entrar</Link></p>
  </section></main>;
}
