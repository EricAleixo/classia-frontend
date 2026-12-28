'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ask } from '@/components/confirm';
import { Button } from '@/components/motion';
import { toast } from '@/components/toast';
import { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Layers,
  Play,
  PlayCircle,
  Trash2,
  Users,
} from 'lucide-react';
import Switch from '@/components/switch';
import { NewLesson } from '@/components/new-lesson';
import { Me, api, useLoad } from '@/lib/api';
import ImageInput from '@/components/image-input';
import { CourseRooms, EditCourse, NewActivity } from '@/components/actions';
import { ActivityBlock, Cover } from '@/components/cards';
import { Crumbs, Empty, Failure, Form, Loading, Panel, Progress, Shell } from '@/components/ui';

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
  const count = `${data.modules.length} ${data.modules.length === 1 ? 'módulo' : 'módulos'}`;
  const remove = async () => {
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
  };
  let position = 0; // numeração corrida das aulas, que atravessa os módulos
  return (
    <>
      <Crumbs crumbs={[['/cursos', 'Cursos']]} title={data.title} />
      <section className="hero grid lg:grid-cols-[minmax(0,1fr)_minmax(0,40%)]">
        <div className="p-6 md:p-8 grid gap-6 content-between order-2 lg:order-1 min-w-0">
          <div className="grid gap-3">
            <h1 className="!text-3xl lg:!text-4xl break-words">{data.title}</h1>
            <p className="soft flex flex-wrap gap-x-5 gap-y-1">
              <span className="flex items-center gap-2">
                <Layers size={16} />
                {count}
              </span>
              <span className="flex items-center gap-2">
                <PlayCircle size={16} />
                {all.length} {all.length === 1 ? 'aula' : 'aulas'}
              </span>
              {data.classrooms.length > 0 && (
                <span className="flex items-center gap-2">
                  <Users size={16} />
                  {data.classrooms.map((c: any) => c.name).join(', ')}
                </span>
              )}
            </p>
          </div>
          {teacher ? (
            <div className="on-dark flex flex-wrap gap-2">
              {rooms.data && (
                <CourseRooms
                  course={data}
                  rooms={rooms.data}
                  onDone={() => {
                    reload();
                    activities.reload();
                  }}
                />
              )}
              <EditCourse course={data} onDone={reload} />
              <Button className="btn" onClick={remove}>
                <Trash2 size={16} />
                Excluir curso
              </Button>
            </div>
          ) : (
            all.length > 0 && (
              <div className="grid gap-5">
                <div className="grid gap-1.5 max-w-md">
                  <Progress done={done} total={all.length} />
                  <p className="soft text-sm">
                    {done} de {all.length}{' '}
                    {all.length === 1 ? 'aula concluída' : 'aulas concluídas'}
                  </p>
                </div>
                {next ? (
                  <Link href={`/aulas/${next.id}`} className="btn accent justify-self-start">
                    <Play size={17} fill="currentColor" />
                    {done ? 'Continuar curso' : 'Começar curso'}
                  </Link>
                ) : (
                  <p className="flex items-center gap-2 font-semibold text-accent">
                    <CheckCircle2 size={19} />
                    Você concluiu este curso
                  </p>
                )}
              </div>
            )
          )}
        </div>
        <div className="relative order-1 lg:order-2 lg:min-h-64">
          <Cover
            course={data}
            className="size-full min-h-44 max-h-96 lg:absolute lg:inset-0 lg:max-h-none lg:min-h-0 rounded-t-2xl lg:rounded-l-none lg:rounded-r-2xl"
          />
          {teacher && (
            <ImageInput
              overlay
              path={`courses/${id}/cover`}
              max={1280}
              label="Trocar capa"
              has={!!data.coverUrl}
              onDone={reload}
            />
          )}
        </div>
      </section>
      <Switch
        line
        label="Conteúdo do curso"
        value={view}
        onChange={setView}
        options={[
          { value: 'aulas', label: 'Conteúdo', icon: BookOpen, count: all.length },
          { value: 'atividades', label: 'Atividades', icon: ClipboardList, count: mine?.length },
        ]}
      />
      {view === 'atividades' ? (
        <ActivityBlock
          teacher={teacher}
          activities={mine}
          empty="Nenhuma atividade para o curso todo."
          action={teacher && <NewActivity rooms={[]} courses={[data]} onDone={activities.reload} />}
        />
      ) : (
        <div
          className={`grid gap-6 items-start ${teacher ? 'xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}
        >
          <div className="grid gap-4 min-w-0">
            {data.modules.length === 0 && (
              <Empty icon={Layers}>
                {teacher
                  ? 'Comece criando o primeiro módulo. As aulas ficam dentro dele.'
                  : 'Este curso ainda não tem aulas.'}
              </Empty>
            )}
            {data.modules.map((m: any, n: number) => {
              const ended = m.lessons.filter((l: any) => l.progress[0]?.completed).length;
              return (
                <details key={m.id} open className="panel">
                  <summary className="flex items-center gap-4 px-5 py-4">
                    <span className="min-w-0 mr-auto">
                      <span className="block text-sm text-muted">Módulo {n + 1}</span>
                      <h2 className="break-words">{m.title}</h2>
                    </span>
                    <span className="text-sm text-muted whitespace-nowrap">
                      {teacher
                        ? `${m.lessons.length} ${m.lessons.length === 1 ? 'aula' : 'aulas'}`
                        : `${ended} de ${m.lessons.length}`}
                    </span>
                    <ChevronDown size={19} className="chevron flex-none text-muted" />
                  </summary>
                  <div className="border-t border-border">
                    {m.lessons.length === 0 ? (
                      <p className="px-5 py-4 text-muted">Nenhuma aula neste módulo.</p>
                    ) : (
                      <ol className="rows">
                        {m.lessons.map((l: any) => {
                          position++;
                          const finished = l.progress[0]?.completed;
                          const current = !teacher && l.id === next?.id;
                          return (
                            <li key={l.id}>
                              <Link
                                href={`/aulas/${l.id}`}
                                className={`row group ${current ? '!bg-secondary' : ''}`}
                              >
                                <span
                                  className={`grid place-items-center size-8 flex-none rounded-full text-sm font-semibold tabular-nums ${finished ? 'bg-solid text-white' : current ? 'bg-accent text-[#10261f]' : 'border border-border text-muted'}`}
                                >
                                  {finished ? (
                                    <Check size={16} strokeWidth={3} aria-label="Concluída" />
                                  ) : current ? (
                                    <Play size={13} fill="currentColor" aria-label="Próxima" />
                                  ) : (
                                    position
                                  )}
                                </span>
                                <span
                                  className={`mr-auto min-w-0 break-words group-hover:underline underline-offset-3 ${current ? 'font-semibold' : ''}`}
                                >
                                  {l.title}
                                </span>
                                {teacher ? (
                                  <span className={l.published ? 'pill ok' : 'pill warn'}>
                                    {l.published ? 'Publicada' : 'Rascunho'}
                                  </span>
                                ) : (
                                  current && (
                                    <span className="link text-sm whitespace-nowrap">Assistir</span>
                                  )
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                    {teacher && (
                      <div className="px-5 py-4 border-t border-border">
                        <NewLesson module={m} onDone={reload} />
                      </div>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
          {teacher && (
            <aside className="grid gap-6 min-w-0">
              <Panel title="Novo módulo">
                <div className="panel-body">
                  <Form
                    submit="Adicionar módulo"
                    done="Módulo criado."
                    onSubmit={async d => {
                      await api(`courses/${id}/modules`, 'POST', Object.fromEntries(d));
                      reload();
                    }}
                  >
                    <label>
                      Nome do módulo
                      <input
                        name="title"
                        required
                        minLength={2}
                        placeholder="Ex.: Funções"
                        className="field"
                      />
                    </label>
                  </Form>
                </div>
              </Panel>
              <Panel title="Publicação">
                <div className="panel-body grid gap-4">
                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dd className="font-display text-2xl font-bold">
                        {all.filter((l: any) => l.published).length}
                      </dd>
                      <dt className="text-sm text-muted">Aulas publicadas</dt>
                    </div>
                    <div>
                      <dd className="font-display text-2xl font-bold">
                        {all.filter((l: any) => !l.published).length}
                      </dd>
                      <dt className="text-sm text-muted">Em rascunho</dt>
                    </div>
                  </dl>
                  <div className="border-t border-border pt-4">
                    <p className="text-sm text-muted mb-2">Turmas com acesso</p>
                    {data.classrooms.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {data.classrooms.map((c: any) => (
                          <Link
                            key={c.id}
                            href={`/turmas/${c.id}`}
                            className="pill hover:underline"
                          >
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="note warn text-sm">
                        Nenhuma turma vê este curso ainda. Use o botão Turmas para liberar o acesso.
                      </p>
                    )}
                  </div>
                </div>
              </Panel>
            </aside>
          )}
        </div>
      )}
    </>
  );
}
