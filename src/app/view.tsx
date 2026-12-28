'use client';
import Link from 'next/link';
import { ReactNode, useContext, useEffect, useState } from 'react';
import { SeedContext } from '@/lib/seed';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Play,
  Radio,
  UserPlus,
} from 'lucide-react';
import { Me, session, useLoad } from '@/lib/api';
import { dayKey, doneOf, lessonsOf, plural, when } from '@/lib/format';
import { NewCourse, ScheduleLive } from '@/components/actions';
import Auth from '@/components/auth';
import { Cover, CourseCards, LiveBanner } from '@/components/cards';
import { PendingRequests } from '@/components/pending';
import { Empty, Failure, Loading, PageHeader, Panel, Progress, Shell } from '@/components/ui';

export default function Home() {
  const logged = !!useContext(SeedContext).me;
  const [local, setLocal] = useState(false); // sessão que o servidor não conseguiu validar
  useEffect(() => setLocal(!!session()), []);
  return logged || local ? <Shell>{me => <Dashboard me={me} />}</Shell> : <Auth />;
}

// quantos dias faltam, contando pelo calendário e não por blocos de 24 horas
const until = (d: string) => {
  const n = Math.round(
    (+new Date(`${dayKey(new Date(d))}T00:00`) - +new Date(`${dayKey(new Date())}T00:00`)) /
      86400000,
  );
  return n < 0 ? 'Atrasada' : n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `Em ${n} dias`;
};

const Heading = ({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children?: ReactNode;
}) => (
  <div className="flex items-end justify-between gap-3">
    <h2 className="!text-xl">{title}</h2>
    {children}
    <Link href={href} className="link text-sm">
      Ver tudo
      <ArrowRight size={15} />
    </Link>
  </div>
);

// aluno: o curso em andamento, com a próxima aula a um clique
function Resume({ course }: { course: any }) {
  const { data } = useLoad(`courses/${course.id}`);
  const lessons = data?.id === course.id ? lessonsOf(data) : [];
  const next = lessons.find((l: any) => !l.progress[0]?.completed);
  const done = doneOf(course),
    total = lessonsOf(course).length;
  return (
    <section
      aria-label="Continuar estudando"
      className="hero overflow-hidden grid md:grid-cols-[minmax(0,1fr)_minmax(0,42%)]"
    >
      <div className="p-6 md:p-8 grid gap-6 content-between order-2 md:order-1">
        <div className="grid gap-2">
          <p className="soft">{done ? 'Continue de onde parou' : 'Comece por aqui'}</p>
          <h2 className="!text-2xl lg:!text-3xl break-words">{course.title}</h2>
          <p className="soft min-h-6">{next && `Próxima aula: ${next.title}`}</p>
        </div>
        <div className="grid gap-5">
          <div className="grid gap-1.5 max-w-md">
            <Progress done={done} total={total} />
            <p className="soft text-sm">
              {done} de {plural(total, 'aula concluída', 'aulas concluídas')}
            </p>
          </div>
          <Link
            href={next ? `/aulas/${next.id}` : `/cursos/${course.id}`}
            className="btn accent justify-self-start"
          >
            <Play size={17} fill="currentColor" />
            {done ? 'Continuar aula' : 'Começar curso'}
          </Link>
        </div>
      </div>
      <Cover course={course} className="order-1 md:order-2 size-full min-h-44 md:min-h-72" />
    </section>
  );
}

function Stats({ items }: { items: [string, ReactNode, string][] }) {
  return (
    <ul className="panel grid grid-cols-2 lg:grid-cols-4 overflow-hidden gap-px !bg-border">
      {items.map(([label, value, href]) => (
        <li key={label} className="bg-card">
          <Link href={href} className="grid gap-0.5 px-5 py-4 h-full hover:bg-card2">
            <b className="font-display text-3xl leading-tight tabular-nums">{value ?? '–'}</b>
            <span className="text-sm text-muted">{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// professor: quem já entregou o quê, das atividades mais recentes
const Deliveries = ({ activities }: { activities: any[] }) => (
  <div className="panel overflow-x-auto">
    <table className="table">
      <thead>
        <tr>
          <th>Atividade</th>
          <th className="hidden sm:table-cell">Prazo</th>
          <th>Entregas</th>
          <th className="!text-right">A avaliar</th>
        </tr>
      </thead>
      <tbody>
        {activities.map(a => (
          <tr key={a.id}>
            <td>
              <Link href={`/atividades/${a.id}`} className="hover:underline">
                <b className="block break-words">{a.title}</b>
                <span className="block text-sm text-muted">{a.target.name}</span>
              </Link>
            </td>
            <td className="hidden sm:table-cell whitespace-nowrap">
              {a.dueAt ? new Date(a.dueAt).toLocaleDateString('pt-BR') : 'Sem prazo'}
            </td>
            <td className="w-1/4 min-w-28">
              <span className="block text-sm tabular-nums mb-1">
                {a.sent} de {a.total}
              </span>
              <progress aria-label="Entregas" className="bar" value={a.sent} max={a.total || 1} />
            </td>
            <td className="text-right tabular-nums">
              {a.sent > a.graded ? <span className="pill warn">{a.sent - a.graded}</span> : '0'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

function Dashboard({ me }: { me: Me }) {
  const rooms = useLoad<any[]>('classrooms');
  const courses = useLoad<any[]>('courses');
  const live = useLoad<any[]>('live');
  const activities = useLoad<any[]>('activities');
  const [asked, setAsked] = useState(0); // força a lista de pedidos a recarregar
  const teacher = me.role !== 'STUDENT';
  const reload = () => {
    setAsked(n => n + 1);
    rooms.reload();
    courses.reload();
    live.reload();
    activities.reload();
  };
  useEffect(() => {
    const t = setInterval(live.reload, 20000);
    return () => clearInterval(t);
  }, [live.reload]);
  const failed = rooms.error || courses.error || live.error || activities.error;

  const today = dayKey(new Date());
  const openRooms = live.data?.filter(s => s.status === 'LIVE') ?? [];
  const upcoming = (live.data ?? []).filter(
    s => s.status === 'SCHEDULED' && dayKey(new Date(s.startsAt)) >= today,
  );
  const todo = activities.data?.filter(a => !a.submittedAt || a.returned);
  const waiting = rooms.data?.filter(r => r._count.requests > 0) ?? [];
  const lessons = courses.data?.reduce((n, c) => n + lessonsOf(c).length, 0);
  const done = courses.data?.reduce((n, c) => n + doneOf(c), 0);

  const agenda = [
    ...upcoming.map(s => ({
      id: s.id,
      at: +new Date(s.startsAt),
      href: `/ao-vivo/${s.id}`,
      icon: Radio,
      color: 'tone-0',
      title: s.title,
      sub: `${s.classroom.name} · ${when(s.startsAt)}`,
      side: until(s.startsAt),
    })),
    ...(teacher ? (activities.data ?? []) : (todo ?? []))
      .filter(a => a.dueAt && (!teacher || dayKey(new Date(a.dueAt)) >= today))
      .map(a => ({
        id: a.id,
        at: +new Date(a.dueAt),
        href: `/atividades/${a.id}`,
        icon: ClipboardList,
        color: 'tone-3',
        title: a.title,
        sub: `${a.target.name} · ${when(a.dueAt)}`,
        side: until(a.dueAt),
      })),
  ]
    .sort((a, b) => a.at - b.at)
    .slice(0, 6);

  // aluno continua o que já começou; senão, o primeiro curso com aula por fazer
  const open = courses.data?.filter(c => doneOf(c) < lessonsOf(c).length) ?? [];
  const current = open.find(c => doneOf(c) > 0) ?? open[0];
  const toGrade = activities.data?.reduce((n, a) => n + (a.sent - a.graded), 0);

  return (
    <>
      <PageHeader
        title={`Olá, ${me.name.split(' ')[0]}`}
        subtitle={
          <span className="inline-block first-letter:uppercase">
            {new Date().toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
        }
      >
        {teacher && (
          <>
            {!!rooms.data?.length && <ScheduleLive ghost rooms={rooms.data} onDone={live.reload} />}
            <NewCourse onDone={courses.reload} />
          </>
        )}
      </PageHeader>
      {failed && <Failure message={failed} retry={reload} />}
      {!teacher && <PendingRequests refresh={asked} onApproved={reload} />}
      {openRooms.map(s => (
        <LiveBanner key={s.id} session={s} />
      ))}
      {!teacher && current && <Resume key={current.id} course={current} />}

      <Stats
        items={
          teacher
            ? [
                ['Cursos', courses.data?.length, '/cursos'],
                ['Turmas', rooms.data?.length, '/turmas'],
                ['Matrículas', rooms.data?.reduce((n, r) => n + r._count.members, 0), '/turmas'],
                ['Entregas para avaliar', toGrade, '/atividades'],
              ]
            : [
                ['Cursos', courses.data?.length, '/cursos'],
                ['Aulas concluídas', courses.data && `${done} de ${lessons}`, '/cursos'],
                ['Atividades a entregar', todo?.length, '/atividades'],
                ['Turmas', rooms.data?.length, '/turmas'],
              ]
        }
      />

      <div className="grid gap-x-6 gap-y-8 items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-8 min-w-0">
          {teacher && (
            <section className="grid gap-4">
              <Heading title="Entregas dos alunos" href="/atividades" />
              {!activities.data ? (
                <Loading count={1} />
              ) : activities.data.length === 0 ? (
                <Empty
                  icon={ClipboardList}
                  action={
                    <Link href="/atividades" className="btn ghost">
                      Ir para Atividades
                    </Link>
                  }
                >
                  Crie uma atividade para acompanhar por aqui quem já entregou.
                </Empty>
              ) : (
                <Deliveries activities={activities.data.slice(0, 5)} />
              )}
            </section>
          )}
          <section className="grid gap-4">
            <Heading title={teacher ? 'Cursos recentes' : 'Meus cursos'} href="/cursos" />
            {!courses.data ? (
              <Loading />
            ) : courses.data.length === 0 ? (
              <Empty
                icon={BookOpen}
                action={
                  !teacher && (
                    <Link href="/turmas" className="btn">
                      Entrar em uma turma
                    </Link>
                  )
                }
              >
                {teacher
                  ? 'Você ainda não criou nenhum curso. Comece pelo botão Novo curso.'
                  : 'Entre em uma turma com o código do professor para ver os cursos dela.'}
              </Empty>
            ) : (
              <CourseCards courses={courses.data.slice(0, 6)} student={!teacher} />
            )}
          </section>
        </div>

        <aside className="grid gap-6 min-w-0 md:grid-cols-2 xl:grid-cols-1 items-start">
          {waiting.length > 0 && (
            <Panel title="Pedidos de entrada">
              <ul className="rows">
                {waiting.map(r => (
                  <li key={r.id}>
                    <Link href={`/turmas/${r.id}`} className="row">
                      <span className="chip tone-3 size-10 rounded-xl">
                        <UserPlus size={18} />
                      </span>
                      <span className="min-w-0 mr-auto">
                        <b className="block break-words">{r.name}</b>
                        <span className="block text-sm text-muted">
                          {plural(r._count.requests, 'aluno aguardando', 'alunos aguardando')}
                        </span>
                      </span>
                      <span className="link text-sm">Aprovar</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel
            title="Próximos compromissos"
            action={
              <Link href="/calendario" className="icon-btn -mr-2" aria-label="Abrir calendário">
                <CalendarDays size={18} />
              </Link>
            }
          >
            {!live.data || !activities.data ? (
              <p className="panel-body text-muted">Carregando…</p>
            ) : agenda.length === 0 ? (
              <p className="panel-body text-muted">
                {teacher
                  ? 'Nada marcado. Agende uma aula ou crie uma atividade com prazo.'
                  : 'Nada marcado. Aulas ao vivo e prazos aparecem aqui.'}
              </p>
            ) : (
              <ul className="rows">
                {agenda.map(({ id, href, icon: Icon, color, title, sub, side }) => (
                  <li key={id}>
                    <Link href={href} className="row !items-start">
                      <span className={`chip ${color} size-10 rounded-xl`}>
                        <Icon size={18} />
                      </span>
                      <span className="mr-auto min-w-0">
                        <b className="block break-words leading-snug">{title}</b>
                        <span className="block text-sm text-muted">{sub}</span>
                      </span>
                      <span
                        className={`text-sm font-semibold whitespace-nowrap ${side === 'Atrasada' ? 'text-destructive' : 'text-primary'}`}
                      >
                        {side}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </>
  );
}
