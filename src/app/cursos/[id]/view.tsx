'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ask } from '@/components/confirm';
import { Button } from '@/components/motion';
import { toast } from '@/components/toast';
import { useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardList, Circle, Trash2 } from 'lucide-react';
import Switch from '@/components/switch';
import { NewLesson } from '@/components/new-lesson';
import { Me, api, useLoad } from '@/lib/api';
import { Cover } from '@/components/cards';
import ImageInput from '@/components/image-input';
import { CourseRooms, EditCourse, NewActivity } from '@/components/actions';
import { ActivityBlock } from '@/components/cards';
import { tone } from '@/lib/format';
import { Empty, Failure, Form, Loading, PageHeader, Panel, Progress, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <Course me={me} />}</Shell>;
}

function Course({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [view, setView] = useState('aulas');
  const { data, error, reload } = useLoad(`courses/${id}`);
  const activities = useLoad<any[]>('activities');
  const rooms = useLoad<any[]>(me.role === 'STUDENT' ? null : 'classrooms');
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading />;
  const teacher = me.role !== 'STUDENT';
  const mine = activities.data?.filter(a => a.target.id === id);
  const all = data.modules.flatMap((m: any) => m.lessons);
  const done = all.filter((l: any) => l.progress[0]?.completed).length;
  const next = all.find((l: any) => !l.progress[0]?.completed);
  return (
    <>
      <PageHeader
        crumbs={[['/cursos', 'Cursos']]}
        title={data.title}
        subtitle={`${all.length} ${all.length === 1 ? 'aula' : 'aulas'}`}
      >
        {teacher && rooms.data && (
          <CourseRooms
            course={data}
            rooms={rooms.data}
            onDone={() => {
              reload();
              activities.reload();
            }}
          />
        )}
        {teacher && (
          <>
            <EditCourse course={data} onDone={reload} />
            <Button
              className="btn danger"
              onClick={async () => {
                if (
                  await ask({
                    title: 'Excluir curso',
                    text: `Excluir “${data.title}”? Os módulos, aulas, vídeos, materiais, o progresso dos alunos e as atividades do curso, com entregas e notas, são apagados. Turmas, aulas ao vivo e gravações continuam. Não dá para desfazer.`,
                    action: 'Excluir',
                    danger: true,
                  })
                )
                  await api(`courses/${id}`, 'DELETE').then(
                    () => {
                      toast('Curso excluído.');
                      router.push('/cursos');
                    },
                    e => toast(e.message, false),
                  );
              }}
            >
              <Trash2 size={16} />
              Excluir curso
            </Button>
          </>
        )}
        {!teacher && next && (
          <Link href={`/aulas/${next.id}`} className="btn">
            {done ? 'Continuar' : 'Começar'}
          </Link>
        )}
      </PageHeader>
      <div className={`${tone(data.id)} relative`}>
        <Cover course={data} className="w-full h-40 md:h-52 rounded-3xl" />
        {teacher && (
          <ImageInput
            overlay
            path={`courses/${id}/cover`}
            max={1280}
            label="Capa"
            has={!!data.coverUrl}
            onDone={reload}
          />
        )}
      </div>
      <div className="grid gap-5 items-start lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid gap-4 min-w-0">
          <Switch
            label="Conteúdo do curso"
            value={view}
            onChange={setView}
            options={[
              { value: 'aulas', label: 'Aulas', icon: BookOpen, count: all.length },
              {
                value: 'atividades',
                label: 'Atividades',
                icon: ClipboardList,
                count: mine?.length,
              },
            ]}
          />
          {view === 'aulas' ? (
            <>
              {data.modules.length === 0 && (
                <Empty>
                  {teacher
                    ? 'Comece criando o primeiro módulo abaixo.'
                    : 'Este curso ainda não tem aulas.'}
                </Empty>
              )}
              {data.modules.map((m: any, n: number) => (
                <Panel
                  key={m.id}
                  title={m.title}
                  action={
                    <span className="text-sm text-muted">
                      Módulo {n + 1} · {m.lessons.length}{' '}
                      {m.lessons.length === 1 ? 'aula' : 'aulas'}
                    </span>
                  }
                >
                  <div className="p-2 grid gap-2">
                    {m.lessons.length === 0 ? (
                      <p className="px-3 py-2 text-muted">Nenhuma aula neste módulo.</p>
                    ) : (
                      <ul>
                        {m.lessons.map((l: any) => (
                          <li key={l.id}>
                            <Link href={`/aulas/${l.id}`} className="row">
                              {!teacher &&
                                (l.progress[0]?.completed ? (
                                  <CheckCircle2
                                    className="text-success flex-none"
                                    aria-label="Concluída"
                                  />
                                ) : (
                                  <Circle
                                    className="text-muted flex-none"
                                    aria-label="Não concluída"
                                  />
                                ))}
                              <span className="mr-auto min-w-0 break-words">{l.title}</span>
                              {teacher && (
                                <span className={l.published ? 'pill ok' : 'pill'}>
                                  {l.published ? 'Publicada' : 'Rascunho'}
                                </span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {teacher && (
                      <div className="px-1 pb-1">
                        <NewLesson module={m} onDone={reload} />
                      </div>
                    )}
                  </div>
                </Panel>
              ))}
              {teacher && (
                <div className="card">
                  <Form
                    submit="Adicionar módulo"
                    done="Módulo criado."
                    onSubmit={async d => {
                      await api(`courses/${id}/modules`, 'POST', Object.fromEntries(d));
                      reload();
                    }}
                  >
                    <label>
                      Novo módulo
                      <input name="title" required minLength={2} className="field" />
                    </label>
                  </Form>
                </div>
              )}
            </>
          ) : (
            <>
              <ActivityBlock
                teacher={teacher}
                activities={mine}
                empty="Nenhuma atividade para o curso todo."
                action={
                  teacher && <NewActivity rooms={[]} courses={[data]} onDone={activities.reload} />
                }
              />
            </>
          )}
        </div>
        <Panel title="Resumo">
          <div className="panel-body grid gap-3">
            <div>
              <p className="text-sm text-muted mb-1">Turmas</p>
              {data.classrooms.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {data.classrooms.map((c: any) => (
                    <Link key={c.id} href={`/turmas/${c.id}`} className="pill">
                      {c.name}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm">Nenhuma turma ainda.</p>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-sm text-muted">Módulos</dt>
                <dd className="text-2xl font-semibold">{data.modules.length}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Aulas</dt>
                <dd className="text-2xl font-semibold">{all.length}</dd>
              </div>
            </dl>
            {teacher ? (
              <p className="text-sm text-muted">
                {all.filter((l: any) => l.published).length} publicada(s),{' '}
                {all.filter((l: any) => !l.published).length} em rascunho.
              </p>
            ) : (
              <>
                <Progress done={done} total={all.length} />
                <p className="text-sm text-muted">
                  {done} de {all.length} concluídas
                </p>
              </>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
