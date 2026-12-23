'use client';
import Link from 'next/link';
import { Me, useLoad } from '@/lib/api';
import { NewActivity } from '@/components/actions';
import { ActivityCards } from '@/components/cards';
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
        <Empty action={create}>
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
        <ActivityCards activities={activities.data} teacher={teacher} />
      )}
    </>
  );
}
