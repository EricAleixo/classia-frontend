'use client';
import { useState } from 'react';
import { BookOpen, LayoutGrid, List as ListIcon, Search } from 'lucide-react';
import { Me, useLoad } from '@/lib/api';
import { doneOf, lessonsOf, norm, plural } from '@/lib/format';
import { setPref, usePref } from '@/lib/prefs';
import { NewCourse } from '@/components/actions';
import { CourseCards, CourseList } from '@/components/cards';
import { Button } from '@/components/motion';
import Select from '@/components/select';
import Switch from '@/components/switch';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <Courses me={me} />}</Shell>;
}

const stage = (c: any) => {
  const done = doneOf(c),
    total = lessonsOf(c).length;
  return total && done === total ? 'fim' : done ? 'andamento' : 'novo';
};

function Courses({ me }: { me: Me }) {
  const courses = useLoad<any[]>('courses');
  const list = usePref('cursos-visao') === 'lista';
  const [q, setQ] = useState('');
  const [room, setRoom] = useState('');
  const [step, setStep] = useState('');
  const teacher = me.role !== 'STUDENT';
  const action = teacher && <NewCourse onDone={courses.reload} />;
  const rooms = new Map<string, string>(
    courses.data?.flatMap(c => c.classrooms.map((r: any) => [r.id, r.name] as [string, string])),
  );
  const shown = courses.data?.filter(
    c =>
      norm(c.title).includes(norm(q.trim())) &&
      (!room || c.classrooms.some((r: any) => r.id === room)) &&
      (!step || stage(c) === step),
  );
  const count = (s: string) => courses.data?.filter(c => stage(c) === s).length;
  return (
    <>
      <PageHeader
        title={teacher ? 'Cursos' : 'Meus cursos'}
        subtitle={
          teacher
            ? 'Organize o conteúdo em módulos e aulas.'
            : 'Tudo o que você está estudando nas suas turmas.'
        }
      >
        {!!courses.data?.length && action}
      </PageHeader>
      {courses.error ? (
        <Failure message={courses.error} retry={courses.reload} />
      ) : !courses.data || !shown ? (
        <Loading />
      ) : courses.data.length === 0 ? (
        <Empty action={action} icon={BookOpen}>
          {!teacher
            ? 'Os cursos das suas turmas aparecem aqui.'
            : 'Crie um curso para organizar suas aulas.'}
        </Empty>
      ) : (
        <>
          {!teacher && (
            <Switch
              line
              label="Situação do curso"
              value={step}
              onChange={setStep}
              options={[
                { value: '', label: 'Todos', count: courses.data.length },
                { value: 'andamento', label: 'Em andamento', count: count('andamento') },
                { value: 'novo', label: 'Não iniciados', count: count('novo') },
                { value: 'fim', label: 'Concluídos', count: count('fim') },
              ]}
            />
          )}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-52 max-w-md">
              <Search
                size={17}
                aria-hidden
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                className="field !pl-9"
                aria-label="Buscar curso"
                placeholder="Buscar curso pelo nome"
                value={q}
                onChange={e => setQ(e.target.value)}
              />
            </div>
            {rooms.size > 1 && (
              <Select
                float
                label="Turma"
                className="min-w-48"
                value={room}
                onChange={setRoom}
                options={[
                  { value: '', label: 'Todas as turmas' },
                  ...[...rooms].map(([value, label]) => ({ value, label })),
                ]}
              />
            )}
            <span className="text-sm text-muted mr-auto" role="status">
              {plural(shown.length, 'curso', 'cursos')}
            </span>
            <div className="max-sm:hidden">
              <Switch
                label="Modo de visualização"
                value={list ? 'lista' : ''}
                onChange={v => setPref('cursos-visao', v)}
                options={[
                  { value: '', label: 'Cards', icon: LayoutGrid },
                  { value: 'lista', label: 'Lista', icon: ListIcon },
                ]}
              />
            </div>
          </div>
          {shown.length === 0 ? (
            <Empty
              icon={Search}
              action={
                <Button
                  className="btn ghost"
                  onClick={() => {
                    setQ('');
                    setRoom('');
                    setStep('');
                  }}
                >
                  Limpar filtros
                </Button>
              }
            >
              Nenhum curso com esses filtros.
            </Empty>
          ) : list ? (
            <CourseList courses={shown} student={!teacher} />
          ) : (
            <CourseCards courses={shown} student={!teacher} />
          )}
        </>
      )}
    </>
  );
}
