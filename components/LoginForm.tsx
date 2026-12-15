'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { button, field, panel } from './ui';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const router = useRouter();

  if (!supabase) {
    return (
      <div className={`${panel} space-y-4`}>
        <p>As contas ainda não estão configuradas neste site. Você pode usar a ficha e os dados sem entrar.</p>
        <Link href="/campaign/local" className={`${button.primary} w-full`}>
          Abrir minha ficha
        </Link>
      </div>
    );
  }
  const client = supabase;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const credentials = { email, password };
    const { data, error } = isSignUp ? await client.auth.signUp(credentials) : await client.auth.signInWithPassword(credentials);
    setBusy(false);

    if (error) setMessage({ text: error.message, error: true });
    else if (!data.session) setMessage({ text: 'Conta criada. Confirme pelo link enviado ao seu e-mail.', error: false });
    else router.push('/');
  }

  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <div>
        <label htmlFor="email" className="mb-1 block text-sm text-mist">
          E-mail
        </label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={field} />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="senha" className="text-sm text-mist">
            Senha
          </label>
          <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)} className="min-h-11 rounded-md px-2 text-sm text-mist transition-all duration-200 ease-in-out hover:text-bone active:scale-95">
            {showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          </button>
        </div>
        <input
          id="senha"
          type={showPassword ? 'text' : 'password'}
          required
          minLength={isSignUp ? 6 : undefined}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={field}
        />
      </div>
      {message && (
        <p role="alert" className={`text-sm ${message.error ? 'text-danger' : 'text-bone'}`}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${button.primary} w-full`}>
        {busy ? 'Aguarde…' : isSignUp ? 'Criar conta' : 'Entrar'}
      </button>
      <button
        type="button"
        onClick={() => {
          setIsSignUp(!isSignUp);
          setMessage(null);
        }}
        className="min-h-11 w-full rounded-md text-sm text-mist transition-all duration-200 ease-in-out hover:text-bone active:scale-95"
      >
        {isSignUp ? 'Já tenho conta' : 'Quero criar uma conta'}
      </button>
    </form>
  );
}
