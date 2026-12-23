'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarClock, Film } from 'lucide-react';
import { Recordings } from '@/components/recordings';
import Switch from '@/components/switch';
import { Me, useLoad } from '@/lib/api';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';
import { ScheduleLive } from '@/components/actions';
import { LiveCards } from '@/components/cards';

export default function Page() {
  return <Shell>{me => <List me={me} />}</Shell>;
}

function List({ me }: { me: Me }) {
  const live = useLoad<any[]>('live');
  const rooms = useLoad<any[]>('classrooms');
  const teacher = me.role !== 'STUDENT';
  const [view, setView] = useState('agenda');
  const schedule = teacher && !!rooms.data?.length && (
    <ScheduleLive rooms={rooms.data} onDone={live.reload} />
  );
  const by = (s: string) => live.data?.filter(x => x.status === s) ?? [];
  // a API devolve da mais distante para a mais antiga; nas próximas, a mais perto vem primeiro
  const groups = [
    ['Acontecendo agora', by('LIVE')],
    ['Próximas', by('SCHEDULED').reverse()],
    ['Encerradas', by('ENDED')],
  ] as const;
  return (
    <>
      <PageHeader title="Aulas ao vivo" subtitle="Agenda das aulas por turma.">
        <Link href="/calendario" className="btn ghost">
          Ver calendário
        </Link>
        {!!live.data?.length && schedule}
      </PageHeader>
      {teacher && (
        <Switch
          label="O que ver"
          value={view}
          onChange={setView}
          options={[
            { value: 'agenda', label: 'Agenda', icon: CalendarClock },
            { value: 'gravacoes', label: 'Gravações', icon: Film },
          ]}
        />
      )}
      {view === 'gravacoes' ? (
        <Recordings />
      ) : (
        <>
          {live.error && <Failure message={live.error} retry={live.reload} />}
          {!live.data ? (
            !live.error && <Loading />
          ) : live.data.length === 0 ? (
            <Empty action={schedule}>
              {teacher && rooms.data?.length === 0 ? (
                <>
                  Crie uma{' '}
                  <Link href="/turmas" className="link">
                    turma
                  </Link>{' '}
                  para agendar aulas.
                </>
              ) : (
                'Nenhuma aula ao vivo agendada.'
              )}
            </Empty>
          ) : (
            groups.map(
              ([title, list]) =>
                list.length > 0 && (
                  <section key={title} className="grid gap-3">
                    <h2>{title}</h2>
                    <LiveCards list={list} />
                  </section>
                ),
            )
          )}
        </>
      )}
    </>
  );
}
