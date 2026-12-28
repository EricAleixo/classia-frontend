'use client';
import { useState } from 'react';
import { Users } from 'lucide-react';
import { Me, useLoad } from '@/lib/api';
import { JoinClassroom, NewClassroom } from '@/components/actions';
import { ClassroomCards } from '@/components/cards';
import { PendingRequests } from '@/components/pending';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <List me={me} />}</Shell>;
}

function List({ me }: { me: Me }) {
  const rooms = useLoad<any[]>('classrooms');
  const teacher = me.role !== 'STUDENT';
  const [asked, setAsked] = useState(0);
  const action = teacher ? (
    <NewClassroom onDone={rooms.reload} />
  ) : (
    <JoinClassroom onDone={() => setAsked(n => n + 1)} />
  );
  return (
    <>
      <PageHeader
        title="Turmas"
        subtitle={teacher ? 'Gerencie suas turmas e os alunos.' : 'As turmas em que você está.'}
      >
        {!!rooms.data?.length && action}
      </PageHeader>
      {!teacher && <PendingRequests refresh={asked} onApproved={rooms.reload} />}
      {rooms.error ? (
        <Failure message={rooms.error} retry={rooms.reload} />
      ) : !rooms.data ? (
        <Loading />
      ) : rooms.data.length === 0 ? (
        <Empty action={action} icon={Users}>
          {teacher
            ? 'Crie sua primeira turma e compartilhe o código com os alunos.'
            : 'Peça o código ao seu professor para entrar na turma.'}
        </Empty>
      ) : (
        <ClassroomCards rooms={rooms.data} />
      )}
    </>
  );
}
