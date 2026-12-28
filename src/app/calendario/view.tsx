'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ClipboardList, Radio } from 'lucide-react';
import { Me, useLoad } from '@/lib/api';
import { dayKey, hour } from '@/lib/format';
import { ScheduleLive } from '@/components/actions';
import { MonthGrid, startOfMonth } from '@/components/calendar';
import { delivery, status } from '@/components/status';
import { Failure, PageHeader, Panel, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <Agenda me={me} />}</Shell>;
}

type Event = {
  id: string;
  at: string;
  day: string;
  title: string;
  room: string;
  href: string;
  live: boolean;
  extra: React.ReactNode;
};

function Agenda({ me }: { me: Me }) {
  const live = useLoad<any[]>('live');
  const activities = useLoad<any[]>('activities');
  const rooms = useLoad<any[]>('classrooms');
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [day, setDay] = useState(() => dayKey(new Date()));
  const teacher = me.role !== 'STUDENT';
  const events: Event[] = [
    ...(live.data ?? []).map(s => ({
      id: s.id,
      at: s.startsAt,
      day: dayKey(new Date(s.startsAt)),
      title: s.title,
      room: s.classroom.name,
      href: `/ao-vivo/${s.id}`,
      live: true,
      extra: status(s.status),
    })),
    ...(activities.data ?? [])
      .filter(a => a.dueAt)
      .map(a => ({
        id: a.id,
        at: a.dueAt,
        day: dayKey(new Date(a.dueAt)),
        title: a.title,
        room: a.target.name,
        href: `/atividades/${a.id}`,
        live: false,
        extra: teacher ? (
          <span className="pill">
            {a.sent}/{a.total}
          </span>
        ) : (
          delivery(a.submittedAt, a.dueAt, a.grade, a.returned)
        ),
      })),
  ].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const of = (k: string) => events.filter(e => e.day === k);
  const cell = (k: string) => {
    const list = of(k);
    if (!list.length) return undefined;
    return {
      label: `${list.length} ${list.length === 1 ? 'compromisso' : 'compromissos'}`,
      node: (
        <>
          <span className="flex gap-1 lg:hidden">
            {list.slice(0, 3).map(e => (
              <i
                key={e.id}
                className={`size-1.5 rounded-full ${e.live ? 'bg-solid dark:bg-primary' : 'bg-[#c07a16]'}`}
              />
            ))}
          </span>
          {list.slice(0, 2).map(e => (
            <span
              key={e.id}
              className={`hidden lg:block truncate rounded-md px-1.5 py-0.5 text-xs font-semibold text-white ${e.live ? 'bg-solid' : 'bg-[#8f5208]'}`}
            >
              {hour(e.at)} {e.title}
            </span>
          ))}
          {list.length > 2 && (
            <span className="hidden lg:block text-xs text-muted">+{list.length - 2}</span>
          )}
        </>
      ),
    };
  };
  const selected = of(day),
    upcoming = events.filter(e => new Date(e.at) >= new Date()).slice(0, 4);
  const item = (e: Event, date: boolean) => (
    <Link href={e.href} className="row !justify-start !items-start">
      <span
        className={`chip ${e.live ? 'tone-0' : 'tone-3'} grid place-items-center size-10 flex-none rounded-xl`}
      >
        {e.live ? <Radio size={18} /> : <ClipboardList size={18} />}
      </span>
      <span className="min-w-0 mr-auto">
        <b className="block break-words">{e.title}</b>
        <span className="block text-sm text-muted">
          {e.live ? 'Aula' : 'Prazo'} ·{' '}
          {date &&
            `${new Date(e.at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} `}
          {hour(e.at)} · {e.room}
        </span>
      </span>
      {e.extra}
    </Link>
  );
  const error = live.error || activities.error;
  return (
    <>
      <PageHeader title="Calendário" subtitle="Aulas agendadas e prazos das atividades.">
        {teacher && !!rooms.data?.length && (
          <ScheduleLive key={day} day={day} rooms={rooms.data} onDone={live.reload} />
        )}
      </PageHeader>
      {error && (
        <Failure
          message={error}
          retry={() => {
            live.reload();
            activities.reload();
          }}
        />
      )}
      <div className="grid gap-5 items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="panel panel-body">
          <MonthGrid
            big
            month={month}
            onMonth={setMonth}
            selected={day}
            onSelect={setDay}
            cell={cell}
          />
          <p className="flex gap-4 mt-3 text-sm text-muted">
            <span className="flex items-center gap-2">
              <i className="size-2.5 rounded-full bg-solid dark:bg-primary" />
              Aula ao vivo
            </span>
            <span className="flex items-center gap-2">
              <i className="size-2.5 rounded-full bg-[#c07a16]" />
              Prazo de atividade
            </span>
          </p>
        </div>
        <div className="grid gap-5 min-w-0">
          <Panel
            title={
              <span className="inline-block first-letter:uppercase">
                {new Date(`${day}T12:00`).toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </span>
            }
          >
            <AnimatePresence mode="wait">
              <motion.ul
                key={day}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="rows"
              >
                {selected.length === 0 ? (
                  <li className="px-5 py-4 text-muted">Nada marcado neste dia.</li>
                ) : (
                  selected.map(e => <li key={e.id}>{item(e, false)}</li>)
                )}
              </motion.ul>
            </AnimatePresence>
          </Panel>
          <Panel title="Próximos compromissos">
            <ul className="rows">
              {upcoming.length === 0 ? (
                <li className="px-5 py-4 text-muted">Nada agendado.</li>
              ) : (
                upcoming.map(e => <li key={e.id}>{item(e, true)}</li>)
              )}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
