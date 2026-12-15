'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { button, field } from './ui';

export default function CampaignForm() {
  const [code, setCode] = useState('');
  const router = useRouter();

  function submit(event: FormEvent) {
    event.preventDefault();
    const id = code.trim();
    if (id) router.push(`/campaign/${encodeURIComponent(id)}`);
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="codigo" className="mb-1 block text-sm text-mist">
        Tem um código de campanha?
      </label>
      <div className="flex gap-2">
        <input id="codigo" value={code} onChange={(event) => setCode(event.target.value)} placeholder="Cole o código" autoComplete="off" className={field} />
        <button type="submit" className={button.ghost} disabled={!code.trim()}>
          Abrir
        </button>
      </div>
    </form>
  );
}
