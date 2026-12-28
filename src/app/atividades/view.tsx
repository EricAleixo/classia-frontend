'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Me, useLoad } from '@/lib/api';
import { NewActivity } from '@/components/actions';
import { ActivityList } from '@/components/cards';
import Switch from '@/components/switch';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <List me={me} />}</Shell>;
}

function List({ me }: { me: Me }) {
  const activities = useLoad<any[]>('activities');
  const rooms = useLoad<any[]>('classrooms');
  const courses = useLoad<any[]>('courses');
  const teacher = me.role !== 'STUDENT';
  const can = !!(rooms.data?.length || courses.data?.length);
  const create = teacher && can && (
    <NewActivity rooms={rooms.data ?? []} courses={courses.data ?? []} onDone={activities.reload} />
  );
  const [view, setView] = useState('todas');
  const all = activities.data ?? [];
  const late = (a: any) => !!a.dueAt && +new Date(a.dueAt) < Date.now();
  const groups: [string, string, any[], string][] = [
    ['todas', 'Todas', all, ''],
    ...((teacher
      ? [
          [
            'avaliar',
            'Para avaliar',
            all.filter(a => a.sent > a.graded),
            'Nenhuma entrega esperando nota.',
          ],
          ['abertas', 'No prazo', all.filter(a => !late(a)), 'Nenhuma atividade no prazo.'],
          [
            'encerradas',
            'Prazo encerrado',
            all.filter(late),
            'Nenhuma atividade com prazo encerrado.',
          ],
        ]
      : [
          [
            'entregar',
            'A entregar',
            all.filter(a => !a.submittedAt || a.returned),
            'Você não tem nada para entregar.',
          ],
          [
            'enviadas',
            'Enviadas',
            all.filter(a => a.submittedAt && !a.returned && a.grade === null),
            'Nenhuma entrega esperando correção.',
          ],
          [
            'avaliadas',
            'Avaliadas',
            all.filter(a => a.grade !== null && !a.returned),
            'Suas notas aparecem aqui.',
          ],
        ]) as [string, string, any[], string][]),
  ];
  const [, , shown, empty] = groups.find(([k]) => k === view)!;
  return (
    <>
      <PageHeader
        title="Atividades"
        subtitle={
          teacher ? 'Crie atividades e acompanhe as entregas.' : 'Envie seus trabalhos por aqui.'
        }
      >
        {!!activities.data?.length && create}
      </PageHeader>
      {activities.error ? (
        <Failure message={activities.error} retry={activities.reload} />
      ) : !activities.data ? (
        <Loading />
      ) : activities.data.length === 0 ? (
        <Empty action={create} icon={ClipboardList}>
          {!teacher ? (
            'Nenhuma atividade por enquanto.'
          ) : can ? (
            'Crie a primeira atividade para uma turma ou um curso.'
          ) : (
            <>
              Crie uma{' '}
              <Link href="/turmas" className="link">
                turma
              </Link>{' '}
              para publicar atividades.
            </>
          )}
        </Empty>
      ) : (
        <>
          <Switch
            line
            label="Situação das atividades"
            value={view}
            onChange={setView}
            options={groups.map(([value, label, list]) => ({ value, label, count: list.length }))}
          />
          {shown.length ? (
            <ActivityList activities={shown} teacher={teacher} />
          ) : (
            <Empty icon={ClipboardList}>{empty}</Empty>
          )}
        </>
      )}
    </>
  );
}
