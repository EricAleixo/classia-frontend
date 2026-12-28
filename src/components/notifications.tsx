'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlarmClock,
  Bell,
  CircleAlert,
  ClipboardList,
  Radio,
  RotateCcw,
  Star,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { useLoad } from '@/lib/api';
import { plural, when } from '@/lib/format';
import type { Profile } from '@/lib/me';
import { Button } from './motion';
import { gradeText } from './status';

type Notice = {
  id: string;
  href: string;
  icon: LucideIcon;
  color: string;
  title: string;
  text: string;
};

const SOON = 3 * 86400000,
  OLD = 14 * 86400000,
  KEY = 'classia-vistos';

// os avisos saem dos próprios dados: aulas no ar, prazos, entregas e pedidos
function notices(teacher: boolean, live: any[], activities: any[], rooms: any[]): Notice[] {
  const now = Date.now();
  const open: Notice[] = live
    .filter(s => s.status === 'LIVE')
    .map(s => ({
      id: `sala:${s.id}`,
      href: `/ao-vivo/${s.id}`,
      icon: Radio,
      color: 'tone-4',
      title: 'Sala aberta',
      text: `${s.title} · ${s.classroom.name}`,
    }));
  const late: Notice[] = [],
    soon: Notice[] = [],
    rest: Notice[] = [];
  for (const a of activities) {
    const left = a.dueAt ? +new Date(a.dueAt) - now : null,
      href = `/atividades/${a.id}`;
    const add = (
      list: Notice[],
      kind: string,
      icon: LucideIcon,
      color: string,
      title: string,
      text: string,
    ) => list.push({ id: `${kind}:${a.id}`, href, icon, color, title, text });
    if (teacher) {
      const missing = a.total - a.sent,
        pending = a.sent - a.graded;
      if (left !== null && left < 0 && left > -OLD && missing > 0)
        add(
          late,
          `atraso:${missing}`,
          CircleAlert,
          'tone-4',
          'Atividade atrasada',
          `${a.title}: ${plural(missing, 'aluno não entregou', 'alunos não entregaram')}`,
        );
      else if (left !== null && left >= 0 && left < SOON && missing > 0)
        add(
          soon,
          'prazo',
          AlarmClock,
          'tone-3',
          'Prazo chegando',
          `${a.title}: ${when(a.dueAt)}, faltam ${missing}`,
        );
      if (pending > 0)
        add(
          rest,
          `avaliar:${pending}`,
          Star,
          'tone-2',
          'Para avaliar',
          `${a.title}: ${plural(pending, 'entrega', 'entregas')}`,
        );
    } else if (a.returned)
      add(late, 'devolvida', RotateCcw, 'tone-3', 'Devolvida para ajustes', a.title);
    else if (a.grade !== null && a.grade !== undefined)
      add(rest, `nota:${a.grade}`, Star, 'tone-2', `Nota ${gradeText(a.grade)}`, a.title);
    else if (!a.submittedAt) {
      if (left !== null && left < 0)
        add(
          late,
          'atraso',
          CircleAlert,
          'tone-4',
          'Atividade atrasada',
          `${a.title}: o prazo era ${when(a.dueAt)}`,
        );
      else if (left !== null && left < SOON)
        add(soon, 'prazo', AlarmClock, 'tone-3', 'Prazo chegando', `${a.title}: ${when(a.dueAt)}`);
      else
        add(
          rest,
          'entregar',
          ClipboardList,
          'tone-1',
          'Para entregar',
          a.dueAt ? `${a.title}: até ${when(a.dueAt)}` : a.title,
        );
    }
  }
  const asks: Notice[] = teacher
    ? rooms
        .filter(r => r._count.requests > 0)
        .map(r => ({
          id: `pedido:${r.id}:${r._count.requests}`,
          href: `/turmas/${r.id}`,
          icon: UserPlus,
          color: 'tone-0',
          title: 'Pedido de entrada',
          text: `${r.name}: ${plural(r._count.requests, 'aluno aguardando', 'alunos aguardando')}`,
        }))
    : [];
  return [...open, ...late, ...soon, ...asks, ...rest];
}

const stored = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
};

export default function Notifications({ me }: { me: Profile }) {
  const live = useLoad<any[]>('live'),
    activities = useLoad<any[]>('activities'),
    rooms = useLoad<any[]>('classrooms');
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<string[] | null>(null); // null até ler o navegador
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => setSeen(stored()), []);
  useEffect(() => {
    const t = setInterval(() => {
      live.reload();
      activities.reload();
      rooms.reload();
    }, 30000);
    return () => clearInterval(t);
  }, [live.reload, activities.reload, rooms.reload]);
  const list = notices(
    me.role !== 'STUDENT',
    live.data ?? [],
    activities.data ?? [],
    rooms.data ?? [],
  );
  const unseen = seen ? list.filter(n => !seen.includes(n.id)) : [];
  const [fresh, setFresh] = useState<string[]>([]); // o que era novo quando o painel abriu
  const toggle = () => {
    if (!open) {
      setFresh(unseen.map(n => n.id));
      const all = list.map(n => n.id);
      setSeen(all);
      localStorage.setItem(KEY, JSON.stringify(all));
    }
    setOpen(!open);
  };
  return (
    <div
      ref={root}
      className="relative"
      onBlur={e => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <Button
        className="icon-btn relative"
        aria-label={
          unseen.length ? `Notificações: ${plural(unseen.length, 'nova', 'novas')}` : 'Notificações'
        }
        aria-expanded={open}
        onClick={toggle}
      >
        <Bell size={20} />
        {unseen.length > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 grid place-items-center rounded-full bg-[#C2413A] text-white text-[.65rem] font-bold"
          >
            {unseen.length > 9 ? '9+' : unseen.length}
          </span>
        )}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            tabIndex={-1}
            className="popover fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 z-40 max-h-[70dvh] overflow-y-auto"
          >
            <p className="px-3 py-2 font-semibold">Notificações</p>
            {list.length === 0 ? (
              <p className="px-3 pb-3 text-sm text-muted">Nada por aqui. Tudo em dia.</p>
            ) : (
              <ul>
                {list.map(({ id, href, icon: Icon, color, title, text }) => (
                  <li key={id}>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      className={`flex gap-3 p-2.5 rounded-xl hover:bg-secondary ${fresh.includes(id) ? 'bg-card2' : ''}`}
                    >
                      <span
                        className={`chip ${color} grid place-items-center size-10 flex-none rounded-xl`}
                      >
                        <Icon size={18} />
                      </span>
                      <span className="min-w-0">
                        <b className="block text-sm">{title}</b>
                        <span className="block text-sm text-muted break-words">{text}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
