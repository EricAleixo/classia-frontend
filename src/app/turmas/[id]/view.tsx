'use client';
import { ask } from '@/components/confirm';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BookOpen, ClipboardList, Trash2, Users } from 'lucide-react';
import Switch from '@/components/switch';
import { Copy, Link2 } from 'lucide-react';
import { Me, api, useLoad } from '@/lib/api';
import { Empty, Failure, Form, Loading, PageHeader, Panel, Shell } from '@/components/ui';
import { toast } from '@/components/toast';
import { AddCourses, EditClassroom, NewActivity, NewCourse } from '@/components/actions';
import { ActivityBlock, CourseCards } from '@/components/cards';
import { Avatar, Button } from '@/components/motion';

export default function Page() {
  return <Shell>{me => <Room me={me} />}</Shell>;
}

function Room({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad(`classrooms/${id}`);
  const [tab, setTab] = useState('');
  const courses = useLoad<any[]>('courses');
  const activities = useLoad<any[]>('activities');
  // novos pedidos aparecem sem recarregar a página
  useEffect(() => {
    if (me.role === 'STUDENT') return;
    const t = setInterval(reload, 15000);
    return () => clearInterval(t);
  }, [me.role, reload]);
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading />;
  const teacher = me.role !== 'STUDENT';
  const fail = (e: Error) => toast(e.message, false);
  const copy = (text: string, done: string) =>
    navigator.clipboard?.writeText(text).then(
      () => toast(done),
      () => toast('Não foi possível copiar.', false),
    ) ?? toast('Copie manualmente.', false);
  const mine = courses.data?.filter(c => c.classrooms.some((r: any) => r.id === id));
  // atividades da própria turma e as dos cursos que ela faz
  const related =
    mine &&
    activities.data?.filter(a => a.target.id === id || mine.some(c => c.id === a.target.id));
  // com pedido esperando, a turma já abre nos alunos
  const view = tab || (teacher && data.requests.length ? 'alunos' : 'cursos');
  const full = data.capacity !== null && data.members.length >= data.capacity;
  const decide = (userId: string, approve: boolean) => (
    setTab('alunos'),
    api(`classrooms/${id}/requests/${userId}`, approve ? 'POST' : 'DELETE')
      .then(() => toast(approve ? 'Aluno aprovado.' : 'Pedido recusado.'), fail)
      .finally(reload)
  );
  return (
    <>
      <PageHeader crumbs={[['/turmas', 'Turmas']]} title={data.name} subtitle={data.description}>
        {teacher && (
          <>
            <EditClassroom room={data} onDone={reload} />
            <Button
              className="btn danger"
              onClick={async () => {
                if (
                  await ask({
                    title: 'Excluir turma',
                    text: `Excluir “${data.name}”? As atividades da turma, as entregas dos alunos e as aulas ao vivo só dela são apagadas. Os cursos e as gravações continuam. Não dá para desfazer.`,
                    action: 'Excluir',
                    danger: true,
                  })
                )
                  await api(`classrooms/${id}`, 'DELETE').then(() => {
                    location.href = '/turmas';
                  }, fail);
              }}
            >
              <Trash2 size={16} />
              Excluir turma
            </Button>
          </>
        )}
        {!teacher && (
          <Button
            className="btn danger"
            onClick={async () => {
              if (
                await ask({
                  title: 'Sair da turma',
                  text: `Sair de ${data.name}?`,
                  action: 'Sair',
                  danger: true,
                })
              )
                await api(`classrooms/${id}/membership`, 'DELETE').then(() => {
                  location.href = '/turmas';
                }, fail);
            }}
          >
            Sair da turma
          </Button>
        )}
      </PageHeader>
      <div className="grid gap-5 items-start lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid gap-4 min-w-0">
          <Switch
            label="Conteúdo da turma"
            value={view}
            onChange={setTab}
            options={[
              { value: 'cursos', label: 'Cursos', icon: BookOpen, count: mine?.length },
              {
                value: 'atividades',
                label: 'Atividades',
                icon: ClipboardList,
                count: related?.length,
              },
              {
                value: 'alunos',
                label: 'Alunos',
                icon: Users,
                count: teacher && data.requests.length ? data.requests.length : data.members.length,
              },
            ]}
          />
          {view === 'cursos' ? (
            <section className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2>Cursos da turma</h2>
                {teacher && courses.data && (
                  <div className="flex flex-wrap gap-2">
                    {courses.data.length > (mine?.length ?? 0) && (
                      <AddCourses
                        room={data}
                        courses={courses.data.filter(c => !mine!.includes(c))}
                        onDone={() => {
                          courses.reload();
                          activities.reload();
                        }}
                      />
                    )}
                    <NewCourse room={data} onDone={courses.reload} />
                  </div>
                )}
              </div>
              {!mine ? (
                <Loading count={2} />
              ) : mine.length === 0 ? (
                <Empty>Nenhum curso nesta turma ainda.</Empty>
              ) : (
                <CourseCards courses={mine} student={!teacher} />
              )}
            </section>
          ) : view === 'atividades' ? (
            <ActivityBlock
              teacher={teacher}
              activities={related}
              empty="Nenhuma atividade para esta turma."
              action={
                teacher &&
                mine && <NewActivity rooms={[data]} courses={mine} onDone={activities.reload} />
              }
            />
          ) : (
            <div className="grid gap-5 min-w-0">
              {teacher && data.requests.length > 0 && (
                <Panel
                  title={`Pedidos para entrar (${data.requests.length})`}
                  action={full && <span className="pill live">Turma lotada</span>}
                >
                  <ul className="p-2">
                    {data.requests.map((r: any) => (
                      <li key={r.userId} className="row flex-wrap">
                        <Avatar name={r.user.name} url={r.user.avatarUrl} />
                        <span className="mr-auto min-w-0 break-words">{r.user.name}</span>
                        <Button
                          className="btn"
                          disabled={full}
                          aria-label={`Aprovar ${r.user.name}`}
                          onClick={() => decide(r.userId, true)}
                        >
                          Aprovar
                        </Button>
                        <Button
                          className="btn danger"
                          aria-label={`Recusar ${r.user.name}`}
                          onClick={() => decide(r.userId, false)}
                        >
                          Recusar
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              <Panel
                title={`Alunos (${data.members.length}${data.capacity ? ` de ${data.capacity}` : ''})`}
              >
                {data.members.length === 0 ? (
                  <p className="panel-body text-muted">
                    {teacher
                      ? 'Compartilhe o código para os alunos entrarem.'
                      : 'Ainda não há alunos nesta turma.'}
                  </p>
                ) : (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Nome</th>
                        {teacher && <th className="!text-right">Ações</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {data.members.map((m: any) => (
                        <tr key={m.userId}>
                          <td>
                            <div className="flex items-center gap-3">
                              <Avatar name={m.user.name} url={m.user.avatarUrl} />
                              {m.user.name}
                            </div>
                          </td>
                          {teacher && (
                            <td className="text-right">
                              <Button
                                className="btn danger"
                                aria-label={`Remover ${m.user.name}`}
                                onClick={async () => {
                                  if (
                                    await ask({
                                      title: 'Remover aluno',
                                      text: `Remover ${m.user.name} da turma?`,
                                      action: 'Remover',
                                      danger: true,
                                    })
                                  )
                                    await api(
                                      `classrooms/${id}/members/${m.userId}`,
                                      'DELETE',
                                    ).then(() => {
                                      toast('Aluno removido.');
                                      reload();
                                    }, fail);
                                }}
                              >
                                Remover
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>
            </div>
          )}
        </div>
        <Panel title="Informações">
          <div className="panel-body grid gap-4">
            <div>
              <p className="text-sm text-muted">Professor(a)</p>
              <p className="font-semibold">{data.teacher.name}</p>
            </div>
            {data.code && (
              <div className="grid gap-2">
                <div>
                  <p className="text-sm text-muted">Código de acesso</p>
                  <p className="text-2xl font-semibold tracking-widest">{data.code}</p>
                </div>
                <Button
                  className="btn"
                  onClick={() =>
                    copy(`${location.origin}/entrar/${data.code}`, 'Link de convite copiado.')
                  }
                >
                  <Link2 size={16} />
                  Copiar link de convite
                </Button>
                <Button className="btn ghost" onClick={() => copy(data.code, 'Código copiado.')}>
                  <Copy size={16} />
                  Copiar código
                </Button>
                <p className="text-sm text-muted">
                  Quem usar o link ou o código entra só depois da sua aprovação.
                </p>
              </div>
            )}
            {teacher && (
              <Form
                key={String(data.capacity)}
                submit="Salvar limite"
                done="Limite atualizado."
                onSubmit={async d => {
                  await api(`classrooms/${id}`, 'PATCH', {
                    capacity: d.get('capacity') ? Number(d.get('capacity')) : null,
                  });
                  reload();
                }}
              >
                <label>
                  Limite de alunos
                  <input
                    name="capacity"
                    type="number"
                    min={1}
                    max={1000}
                    defaultValue={data.capacity ?? ''}
                    placeholder="Sem limite"
                    className="field"
                  />
                </label>
              </Form>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
