'use client';
import { motion } from 'framer-motion';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import { Me, useLoad } from '@/lib/api';
import { setPref, usePref } from '@/lib/prefs';
import { NewCourse } from '@/components/actions';
import { CourseCards, CourseList } from '@/components/cards';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <Courses me={me} />}</Shell>;
}

function Courses({ me }: { me: Me }) {
  const courses = useLoad<any[]>('courses');
  const list = usePref('cursos-visao') === 'lista';
  const teacher = me.role !== 'STUDENT';
  const action = teacher && <NewCourse onDone={courses.reload} />;
  return (
    <>
      <PageHeader
        title="Cursos"
        subtitle={
          teacher ? 'Organize o conteúdo em módulos e aulas.' : 'Os cursos das suas turmas.'
        }
      >
        {!!courses.data?.length && (
          <>
            <div role="group" aria-label="Modo de visualização" className="tabs !flex-nowrap">
              {(
                [
                  ['', 'Cards', LayoutGrid],
                  ['lista', 'Lista', ListIcon],
                ] as const
              ).map(([v, label, Icon]) => {
                const on = (v === 'lista') === list;
                return (
                  <motion.button
                    key={label}
                    whileTap={{ scale: 0.93 }}
                    aria-pressed={on}
                    onClick={() => setPref('cursos-visao', v)}
                    className={`tab flex items-center gap-2 ${on ? '!text-white bg-[#7652C8]' : ''}`}
                  >
                    <Icon size={16} />
                    {label}
                  </motion.button>
                );
              })}
            </div>
            {action}
          </>
        )}
      </PageHeader>
      {courses.error ? (
        <Failure message={courses.error} retry={courses.reload} />
      ) : !courses.data ? (
        <Loading />
      ) : courses.data.length === 0 ? (
        <Empty action={action}>
          {!teacher
            ? 'Os cursos das suas turmas aparecem aqui.'
            : 'Crie um curso para organizar suas aulas.'}
        </Empty>
      ) : list ? (
        <CourseList courses={courses.data} student={!teacher} />
      ) : (
        <CourseCards courses={courses.data} student={!teacher} />
      )}
    </>
  );
}
