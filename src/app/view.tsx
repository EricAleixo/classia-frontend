'use client';
import Link from 'next/link';
import { useContext, useEffect, useState } from 'react';
import { SeedContext } from '@/lib/seed';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CalendarClock,
  ChartColumn,
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  GraduationCap,
  Radio,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { Me, session, useLoad } from '@/lib/api';
import { dayKey, doneOf, lessonsOf, plural, tone, when } from '@/lib/format';
import Auth from '@/components/auth';
import { Arcs, Cover } from '@/components/cards';
import { useEnter } from '@/components/motion';
import { PendingRequests } from '@/components/pending';
import { Empty, Failure, Loading, Shell } from '@/components/ui';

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

// barra cheia = feito; parte hachurada = o que falta
function Bars({
  items,
  enter,
}: {
  items: { id: string; href: string; label: string; value: number; max: number }[];
  enter: false | { height: number };
}) {
  const top = Math.max(1, ...items.map(i => i.max));
  return (
    <div className="flex items-end gap-2 md:gap-3 h-56">
      {items.map((i, n) => (
        <Link
          key={i.id}
          href={i.href}
          title={`${i.label}: ${i.value} de ${i.max}`}
          aria-label={`${i.label}: ${i.value} de ${i.max}`}
          className="group flex-1 min-w-0 max-w-20 h-full flex flex-col justify-end gap-1.5"
        >
          <div className="flex-1 flex items-end">
            <div
              className="hatch relative w-full rounded-xl overflow-hidden group-hover:opacity-85"
              style={{ height: `${Math.max(8, (100 * i.max) / top)}%` }}
            >
              <motion.span
                className="art tone-0 !absolute inset-x-0 bottom-0 rounded-xl"
                initial={enter}
                animate={{ height: `${i.max ? (100 * i.value) / i.max : 0}%` }}
                transition={{ duration: 0.8, delay: n * 0.04 }}
              />
            </div>
          </div>
          <span className="block truncate text-center text-[.7rem] text-muted">{i.label}</span>
        </Link>
      ))}
    </div>
  );
}

// faixa de blocos repartida entre três situações
function Segments({ parts }: { parts: [string, number, string][] }) {
  const total = parts.reduce((n, p) => n + p[1], 0),
    size = 24;
  let sum = 0,
    used = 0;
  const blocks = total
    ? parts.flatMap(([, n, cls]) => {
        sum += n;
        const end = Math.round((size * sum) / total),
          count = end - used;
        used = end;
        return Array<string>(count).fill(cls);
      })
    : Array<string>(size).fill('hatch');
  return (
    <>
      <div aria-hidden className="flex gap-1 h-10">
        {blocks.map((c, i) => (
          <span key={i} className={`flex-1 rounded-[.3rem] ${c}`} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {parts.map(([label, n, cls]) => (
          <li key={label} className="flex items-center gap-1.5">
            <i className={`size-2.5 rounded-full ${cls}`} />
            {label} <b className="text-foreground tabular-nums">{n}</b>
          </li>
        ))}
      </ul>
    </>
  );
}

const Figure = ({ value, label }: { value: number | undefined; label: string }) => (
  <div>
    <b className="block text-3xl tabular-nums font-[Manrope]">{value ?? '–'}</b>
    <span className="text-xs text-muted">{label}</span>
  </div>
);

const box = 'rounded-3xl bg-card border border-border';

// sem nada para medir, explica o motivo no lugar de um gráfico zerado
function NoProgress({ teacher, hasItems }: { teacher: boolean; hasItems: boolean }) {
  const [title, text, href, action] = teacher
    ? hasItems
      ? [
          'Ainda não há entregas para acompanhar',
          'As atividades criadas ainda não têm alunos.',
          '/turmas',
          'Ver turmas',
        ]
      : [
          'Nenhuma atividade ainda',
          'Crie a primeira para acompanhar quem entregou.',
          '/atividades',
          'Criar atividade',
        ]
    : hasItems
      ? [
          'Seu progresso começa em breve',
          'Quando o professor publicar as aulas, elas aparecem aqui.',
          '/cursos',
          'Ver cursos',
        ]
      : [
          'Você ainda não tem cursos',
          'Entre em uma turma para ver os cursos dela.',
          '/turmas',
          'Entrar em uma turma',
        ];
  // barras de exemplo, apagadas, mostram o que vai aparecer ali
  return (
    <div className="relative grid place-items-center min-h-72 text-center">
      <div aria-hidden className="absolute inset-0 flex items-end justify-center gap-3 opacity-40">
        {[35, 55, 45, 80, 60, 95, 70, 50, 65, 40].map((height, i) => (
          <span
            key={i}
            className="hatch flex-1 max-w-14 rounded-xl"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
      <div className="relative grid justify-items-center gap-3 rounded-3xl bg-card/90 px-6 py-5">
        <span className="art tone-0 grid place-items-center size-16 rounded-2xl">
          <ChartColumn size={30} />
        </span>
        <div>
          <h3>{title}</h3>
          <p className="text-sm text-muted">{text}</p>
        </div>
        <Link href={href} className="btn">
          {action}
        </Link>
      </div>
    </div>
  );
}

function Dashboard({ me }: { me: Me }) {
  const rooms = useLoad<any[]>('classrooms');
  const courses = useLoad<any[]>('courses');
  const live = useLoad<any[]>('live');
  const materials = useLoad<any[]>('materials');
  const activities = useLoad<any[]>('activities');
  const [asked, setAsked] = useState(0); // força a lista de pedidos a recarregar
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState<string | null>(null); // null = busca fechada
  const teacher = me.role !== 'STUDENT';
  const enterMain = useEnter({ opacity: 0, y: 14 }),
    enterBar = useEnter({ height: 0 });
  const reload = () => {
    setAsked(n => n + 1);
    rooms.reload();
    courses.reload();
    live.reload();
    materials.reload();
    activities.reload();
  };
  useEffect(() => {
    const t = setInterval(live.reload, 20000);
    return () => clearInterval(t);
  }, [live.reload]);
  const openRooms = live.data?.filter(s => s.status === 'LIVE') ?? [];
  const failed = rooms.error || courses.error || live.error || materials.error || activities.error;

  // próxima aula: a que está no ar, ou a agendada mais perto
  const today = dayKey(new Date());
  const upcoming = [...(live.data ?? [])]
    .filter(
      s =>
        s.status === 'LIVE' || (s.status === 'SCHEDULED' && dayKey(new Date(s.startsAt)) >= today),
    )
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  const next = upcoming.find(s => s.status === 'LIVE') ?? upcoming[0];
  const todo = activities.data?.filter(a => !a.submittedAt || a.returned);
  const waiting = rooms.data?.filter(r => r._count.requests > 0) ?? [];
  const lessons = courses.data?.reduce((n, c) => n + lessonsOf(c).length, 0);
  const done = courses.data?.reduce((n, c) => n + doneOf(c), 0);

  const agenda = [
    ...waiting.map(r => ({
      id: `p${r.id}`,
      href: `/turmas/${r.id}`,
      icon: UserPlus,
      color: 'tone-4',
      title: r.name,
      sub: plural(r._count.requests, 'pedido para entrar', 'pedidos para entrar'),
      side: 'Aprovar',
    })),
    ...[
      ...upcoming
        .filter(s => s !== next)
        .map(s => ({
          id: s.id,
          at: +new Date(s.startsAt),
          href: `/ao-vivo/${s.id}`,
          icon: Radio,
          color: 'tone-1',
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
    ].sort((a, b) => a.at - b.at),
  ].slice(0, 5);

  const bars = teacher
    ? (activities.data ?? [])
        .slice(0, 12)
        .reverse()
        .map(a => ({
          id: a.id,
          href: `/atividades/${a.id}`,
          label: a.title,
          value: a.sent,
          max: a.total,
        }))
    : (courses.data ?? []).slice(0, 12).map(c => ({
        id: c.id,
        href: `/cursos/${c.id}`,
        label: c.title,
        value: doneOf(c),
        max: lessonsOf(c).length,
      }));
  const sum = (key: string) => activities.data?.reduce((n, a) => n + a[key], 0);
  const expected = teacher ? sum('total') : lessons,
    made = teacher ? sum('sent') : done;
  const graded = sum('graded') ?? 0;
  const situation: [string, number, string][] = teacher
    ? [
        ['Avaliadas', graded, 'seg-a'],
        ['A avaliar', (made ?? 0) - graded, 'seg-b'],
        ['Não enviadas', (expected ?? 0) - (made ?? 0), 'hatch'],
      ]
    : (() => {
        const of = (courses.data ?? []).map(c => [doneOf(c), lessonsOf(c).length]);
        const ended = of.filter(([d, n]) => n > 0 && d === n).length,
          going = of.filter(([d, n]) => d > 0 && d < n).length;
        return [
          ['Concluídos', ended, 'seg-a'],
          ['Em andamento', going, 'seg-b'],
          ['Não iniciados', of.length - ended - going, 'hatch'],
        ] as [string, number, string][];
      })();

  const shown = courses.data?.filter(
    c =>
      (!filter || c.classrooms.some((r: any) => r.id === filter)) &&
      c.title.toLowerCase().includes((query ?? '').toLowerCase()),
  );
  // destaque: aluno continua o que começou; senão, o curso mais recente
  const featured =
    (!teacher && courses.data?.find(c => doneOf(c) < lessonsOf(c).length)) || courses.data?.[0];
  const stats = [
    ['Turmas', rooms.data?.length, Users, '/turmas', 'tone-0'],
    ['Cursos', courses.data?.length, BookOpen, '/cursos', 'tone-1'],
    teacher
      ? [
          'Matrículas',
          rooms.data?.reduce((n, r) => n + r._count.members, 0),
          GraduationCap,
          '/turmas',
          'tone-2',
        ]
      : ['Aulas feitas', courses.data && `${done}/${lessons}`, CheckCircle2, '/cursos', 'tone-2'],
    teacher
      ? ['Materiais', materials.data?.length, FolderOpen, '/materiais', 'tone-3']
      : ['A entregar', todo?.length, ClipboardList, '/atividades', 'tone-3'],
  ] as const;

  return (
    <>
      <div>
        <p className="text-sm text-muted first-letter:uppercase">
          {new Date().toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
        <h1>Olá, {me.name.split(' ')[0]}</h1>
      </div>
      {failed && <Failure message={failed} retry={reload} />}
      {!teacher && <PendingRequests refresh={asked} onApproved={reload} />}
      {teacher && openRooms.length > 0 && (
        <section
          aria-label="Salas abertas ao vivo"
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
        >
          {openRooms.map(s => (
            <Link
              key={s.id}
              href={`/ao-vivo/${s.id}`}
              className="art tone-4 rounded-3xl p-5 flex items-center gap-4"
            >
              <span className="grid place-items-center size-12 flex-none rounded-2xl bg-white/20 animate-pulse">
                <Radio size={22} />
              </span>
              <span className="min-w-0 mr-auto">
                <span className="block text-xs font-semibold uppercase tracking-wider opacity-85">
                  Sala aberta agora
                </span>
                <b className="block truncate text-lg">{s.title}</b>
                <span className="block truncate text-sm opacity-90">{s.classroom.name}</span>
              </span>
              <span className="pill glass">Entrar</span>
            </Link>
          ))}
        </section>
      )}

      <motion.div
        initial={enterMain}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 items-start xl:grid-cols-[minmax(0,1fr)_23rem]"
      >
        <div className="grid gap-4 min-w-0">
          <section className={`${box} p-5 md:p-6 grid gap-5`}>
            <div className="flex items-center justify-between gap-3">
              <h2>{teacher ? 'Entregas por atividade' : 'Seu progresso'}</h2>
              <Link href={teacher ? '/atividades' : '/cursos'} className="link text-sm">
                Ver tudo
              </Link>
            </div>
            {!(teacher ? activities.data : courses.data) ? (
              <Loading count={1} />
            ) : !expected ? (
              <NoProgress
                teacher={teacher}
                hasItems={!!(teacher ? activities.data?.length : courses.data?.length)}
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-x-8 gap-y-2">
                  <Figure
                    value={expected}
                    label={teacher ? 'Entregas esperadas' : 'Aulas no total'}
                  />
                  <Figure value={made} label={teacher ? 'Enviadas' : 'Concluídas'} />
                  <Figure value={expected - (made ?? 0)} label={teacher ? 'Pendentes' : 'Faltam'} />
                </div>
                <Bars items={bars.filter(bar => bar.max > 0)} enter={enterBar} />
                <p className="flex gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <i className="size-2.5 rounded-full seg-a" />
                    {teacher ? 'Enviadas' : 'Concluídas'}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="size-2.5 rounded-full hatch" />
                    {teacher ? 'Pendentes' : 'Faltam'}
                  </span>
                </p>
              </>
            )}
          </section>

          <section className={`${box} p-5 md:p-6 grid gap-4`}>
            <div className="flex items-center justify-between gap-3">
              <h2>Cursos</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Buscar curso"
                aria-expanded={query !== null}
                onClick={() => setQuery(q => (q === null ? '' : null))}
              >
                <Search size={18} />
              </button>
            </div>
            {query !== null && (
              <input
                autoFocus
                className="field"
                placeholder="Nome do curso"
                aria-label="Nome do curso"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            )}
            <div
              role="group"
              aria-label="Filtrar por turma"
              className="flex gap-5 overflow-x-auto border-b border-border"
            >
              {[{ id: '', name: 'Todos' }, ...(rooms.data ?? [])].map(r => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={filter === r.id}
                  onClick={() => setFilter(r.id)}
                  className={`pb-2 -mb-px border-b-2 text-sm whitespace-nowrap ${filter === r.id ? 'border-primary font-semibold' : 'border-transparent text-muted'}`}
                >
                  {r.name}
                </button>
              ))}
            </div>
            {!shown ? (
              <Loading />
            ) : shown.length === 0 ? (
              <Empty>
                {query || filter
                  ? 'Nenhum curso neste filtro.'
                  : teacher
                    ? 'Nenhum curso ainda.'
                    : 'Os cursos das suas turmas aparecem aqui.'}
              </Empty>
            ) : (
              <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
                {shown.slice(0, 6).map(c => (
                  <li key={c.id} className="min-w-0">
                    <motion.div whileHover={{ y: -4 }}>
                      <Link href={`/cursos/${c.id}`} className="grid grid-cols-1 gap-2">
                        <span
                          className={`art ${tone(c.id)} relative grid place-items-center h-40 rounded-2xl overflow-hidden`}
                        >
                          {c.coverUrl ? (
                            <Cover course={c} className="absolute inset-0 size-full" />
                          ) : (
                            <BookOpen size={56} strokeWidth={1.4} />
                          )}
                          <span className="pill glass absolute top-3 left-3">
                            {plural(lessonsOf(c).length, 'aula', 'aulas')}
                          </span>
                        </span>
                        <span>
                          <span className="block text-xs text-muted truncate">
                            {c.classrooms
                              .map((x: any) => rooms.data?.find(r => r.id === x.id)?.name)
                              .filter(Boolean)
                              .join(', ') || 'Sem turma'}
                          </span>
                          <b className="line-clamp-2 break-words">{c.title}</b>
                        </span>
                      </Link>
                    </motion.div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.map(([label, value, Icon, href, color]) => (
              <motion.div key={label} whileHover={{ y: -4 }}>
                <Link
                  href={href}
                  className={`art ${color} flex flex-col justify-between gap-4 h-full min-h-40 rounded-3xl p-5`}
                >
                  <Icon
                    aria-hidden
                    className="absolute right-3 top-3 size-20 opacity-20"
                    strokeWidth={1.5}
                  />
                  <span className="grid place-items-center size-11 rounded-2xl bg-white/20">
                    <Icon size={22} />
                  </span>
                  <span className="relative min-w-0">
                    <b className="block text-4xl leading-none tabular-nums font-[Manrope]">
                      {value ?? '–'}
                    </b>
                    <span className="block truncate mt-1 font-semibold">{label}</span>
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        <aside className="grid gap-4 min-w-0 md:grid-cols-2 xl:grid-cols-1 items-start">
          <section className={`${box} overflow-hidden md:row-span-2 xl:row-span-1`}>
            <div className="next-head p-5 min-h-48 flex flex-col justify-between gap-4">
              <span
                className={
                  next?.status === 'LIVE' ? 'pill live self-start' : 'pill glass self-start'
                }
              >
                {next?.status === 'LIVE' ? 'Ao vivo agora' : 'Próxima aula'}
              </span>
              {!live.data ? (
                <p>Carregando…</p>
              ) : next ? (
                <div className="grid gap-3">
                  <div>
                    <h2 className="!text-2xl break-words">{next.title}</h2>
                    <p className="text-sm opacity-80">
                      {next.classroom.name} · {when(next.startsAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <b>{next.status === 'LIVE' ? '' : until(next.startsAt)}</b>
                    <Link href={`/ao-vivo/${next.id}`} className="btn light">
                      <Radio size={17} />
                      {next.status === 'LIVE' ? 'Entrar' : 'Abrir'}
                    </Link>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 className="!text-2xl">Nenhuma aula agendada</h2>
                  <p className="text-sm opacity-80">
                    {teacher
                      ? 'Marque a próxima pelo Calendário.'
                      : 'Quando o professor marcar, ela aparece aqui.'}
                  </p>
                </div>
              )}
            </div>
            {agenda.length === 0 ? (
              <p className="p-5 text-sm text-muted">Nada mais na agenda.</p>
            ) : (
              <ul className="px-4 divide-y divide-border">
                {agenda.map(({ id, href, icon: Icon, color, title, sub, side }) => (
                  <li key={id}>
                    <Link href={href} className="flex items-center gap-3 py-3 hover:opacity-80">
                      <span
                        className={`art ${color} grid place-items-center size-10 flex-none rounded-xl`}
                      >
                        <Icon size={18} />
                      </span>
                      <span className="mr-auto min-w-0">
                        <b className="block truncate text-sm">{title}</b>
                        <span className="block truncate text-xs text-muted">{sub}</span>
                      </span>
                      <b className="text-xs whitespace-nowrap text-primary">{side}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/calendario"
              className="flex items-center justify-center gap-2 p-3 border-t border-border link text-sm"
            >
              <CalendarClock size={16} />
              Ver tudo
            </Link>
          </section>

          {situation.some(([, count]) => count > 0) && (
            <section className={`${box} p-5 grid gap-3`}>
              <h2>
                {teacher
                  ? plural(expected ?? 0, 'entrega esperada', 'entregas esperadas')
                  : plural(courses.data?.length ?? 0, 'curso matriculado', 'cursos matriculados')}
              </h2>
              <Segments parts={situation} />
            </section>
          )}

          {featured && (
            <section className="promo rounded-3xl p-5 flex flex-col justify-between gap-4 min-h-64 overflow-hidden relative">
              <Arcs className="right-4 top-4" />
              <div className="relative flex flex-wrap gap-2">
                <span className="pill glass">
                  {plural(lessonsOf(featured).length, 'aula', 'aulas')}
                </span>
                <span className="pill glass">
                  {teacher
                    ? plural(featured.classrooms.length, 'turma', 'turmas')
                    : `${doneOf(featured)} feitas`}
                </span>
              </div>
              <div className="relative grid grid-cols-1 gap-3">
                <div>
                  <p className="text-sm opacity-85">
                    {teacher ? 'Curso em destaque' : 'Continue de onde parou'}
                  </p>
                  <h2 className="!text-2xl break-words">{featured.title}</h2>
                </div>
                <Link href={`/cursos/${featured.id}`} className="btn light justify-center">
                  Ver curso
                </Link>
              </div>
            </section>
          )}
        </aside>
      </motion.div>
    </>
  );
}
