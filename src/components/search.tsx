'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Search as Icon } from 'lucide-react';
import { api } from '@/lib/api';
import { norm } from '@/lib/format';

type Item = { href: string; label: string; kind: string };

export default function Search() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  async function load() {
    setOpen(true);
    const get = (path: string) => api<any[]>(path).catch(() => []);
    const [rooms, courses, live, materials, activities] = await Promise.all(
      ['classrooms', 'courses', 'live', 'materials', 'activities'].map(get),
    );
    setItems([
      ...rooms.map(r => ({ href: `/turmas/${r.id}`, label: r.name, kind: 'Turma' })),
      ...courses.map(c => ({ href: `/cursos/${c.id}`, label: c.title, kind: 'Curso' })),
      ...activities.map(a => ({ href: `/atividades/${a.id}`, label: a.title, kind: 'Atividade' })),
      ...live.map(s => ({ href: `/ao-vivo/${s.id}`, label: s.title, kind: 'Ao vivo' })),
      ...materials.map(m => ({ href: `/aulas/${m.lessonId}`, label: m.name, kind: 'Material' })),
    ]);
  }
  const found = q.trim()
    ? items?.filter(i => norm(i.label).includes(norm(q.trim()))).slice(0, 8)
    : undefined;
  const close = () => {
    setOpen(false);
    setQ('');
    input.current?.blur();
  };
  return (
    <form
      role="search"
      className="relative flex-1 max-w-lg min-w-0"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') close();
      }}
      onSubmit={e => {
        e.preventDefault();
        if (found?.[0]) {
          router.push(found[0].href);
          close();
        }
      }}
    >
      <Icon size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input
        ref={input}
        type="search"
        aria-label="Buscar na plataforma"
        placeholder="Buscar cursos, turmas, atividades…"
        autoComplete="off"
        className="field !pl-9 !border-transparent !bg-background"
        value={q}
        onChange={e => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={load}
      />
      {open && q.trim() && (
        <ul className="popover absolute inset-x-0 top-full mt-2">
          {!found ? (
            <li className="row text-muted">Buscando…</li>
          ) : found.length === 0 ? (
            <li className="row text-muted">Nada encontrado.</li>
          ) : (
            found.map((i, n) => (
              <li key={n}>
                <Link href={i.href} className="row" onClick={close}>
                  <span className="truncate">{i.label}</span>
                  <span className="pill">{i.kind}</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      )}
    </form>
  );
}
