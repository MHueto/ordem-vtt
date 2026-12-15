'use client';
import { useEffect, useState } from 'react';
import type { RollEntry } from '@/lib/useRolls';

/** No celular o resultado fica abaixo dos atributos; esta faixa o mantém à vista. */
export default function ResultBar({ entry }: { entry: RollEntry }) {
  const [resultVisible, setResultVisible] = useState(false);

  useEffect(() => {
    const result = document.querySelector('#dados [aria-live]');
    if (!result) return;
    const observer = new IntersectionObserver(([item]) => setResultVisible(item.isIntersecting), { threshold: 0.5 });
    observer.observe(result);
    return () => observer.disconnect();
  }, []);

  if (resultVisible) return null;

  return (
    <a href="#dados" className="fixed inset-x-4 bottom-2 flex items-center gap-4 rounded-xl border border-mist bg-raised px-4 py-2 shadow-2xl transition-all duration-200 ease-in-out active:scale-95 lg:hidden">
      <span className="font-display text-5xl font-black tabular-nums">{entry.total}</span>
      <span className="min-w-0 flex-1 truncate text-sm">{entry.label}</span>
      <span className="text-sm text-mist">Ver dados</span>
    </a>
  );
}
