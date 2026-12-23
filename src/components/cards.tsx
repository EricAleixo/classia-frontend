'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  Layers,
  Presentation,
  Users,
} from 'lucide-react';
import { doneOf, hour, initials, lessonsOf, plural, size, tone, when } from '@/lib/format';
import { Rise } from './motion';
import { delivery, status } from './status';
import { Empty, Loading, Progress } from './ui';

// arcos da logo como textura de fundo
// símbolo da marca como marca-d’água: fica sempre inteiro dentro do card
export const Arcs = ({ className = 'right-3 bottom-3' }: { className?: string }) => (
  <svg
    aria-hidden
    viewBox="30 30 832 885"
    className={`absolute h-20 opacity-25 pointer-events-none ${className}`}
    fill="#fff"
  >
    <path
      fillRule="evenodd"
      d="M152 737C85 670 40 575 40 470C40 230 250 42 495 42C640 42 750 100 820 185C850 222 842 280 808 308C775 335 725 332 698 308C660 278 618 260 570 260C480 258 405 320 372 415C355 470 325 502 272 507C195 515 142 575 142 655C142 690 145 712 152 737ZM343 406a78 78 0 1 0-156 0a78 78 0 1 0 156 0Z"
    />
    <path d="M300 543C345 543 385 565 412 603C480 690 570 737 670 738C730 740 780 722 815 716C838 712 842 736 830 752C750 845 640 903 510 903C330 903 180 780 180 665C180 598 232 543 300 543Z" />
    <circle cx="748" cy="623" r="88" />
  </svg>
);

export function Ring({ done, total }: { done: number; total: number }) {
  const p = total ? done / total : 0;
  return (
    <span
      className="relative inline-grid place-items-center size-14 flex-none"
      role="img"
      aria-label={`${Math.round(p * 100)}% concluído`}
    >
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" stroke="var(--soft)" strokeWidth="4" />
        {done > 0 && (
          <motion.circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke="var(--glow)"
            strokeWidth="4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: p }}
            transition={{ duration: 0.9 }}
          />
        )}
      </svg>
      <b className="text-xs">{Math.round(p * 100)}%</b>
    </span>
  );
}

export const Cover = ({ course, className = '' }: { course: any; className?: string }) =>
  course.coverUrl ? (
    <img src={course.coverUrl} alt="" className={`object-cover ${className}`} />
  ) : (
    <span aria-hidden className={`art ${tone(course.id)} grid ${className}`}>
      <Arcs />
      <b className="self-end justify-self-start p-4 text-3xl font-[Manrope] opacity-90">
        {initials(course.title)}
      </b>
    </span>
  );

const roomNames = (c: any) => c.classrooms.map((r: any) => r.name).join(', ');

export const CourseCards = ({ courses, student }: { courses: any[]; student: boolean }) => (
  <div className="grid-cards">
    {courses.map((c, i) => {
      const total = lessonsOf(c).length,
        done = doneOf(c);
      return (
        <Rise key={c.id} i={i}>
          <Link href={`/cursos/${c.id}`} className={`glow-card ${tone(c.id)}`}>
            <div className="relative">
              <Cover course={c} className="h-36 w-full" />
              <span className="pill glass absolute top-3 left-3">
                <Layers size={13} />
                {plural(c.modules.length, 'módulo', 'módulos')}
              </span>
            </div>
            <div className="p-4 flex items-center gap-3">
              <div className="min-w-0 mr-auto">
                <h3 className="break-words">{c.title}</h3>
                {student && c.classrooms.length > 0 && (
                  <p className="mt-1">
                    <span className="pill max-w-full !whitespace-normal">
                      <Users size={13} className="flex-none" />
                      {roomNames(c)}
                    </span>
                  </p>
                )}
                <p className="text-sm text-muted flex items-center gap-1.5 mt-1">
                  <BookOpen size={14} />
                  {plural(total, 'aula', 'aulas')}
                  {student && total > 0 && ` · ${done} ${done === 1 ? 'feita' : 'feitas'}`}
                </p>
              </div>
              {student ? (
                <Ring done={done} total={total} />
              ) : (
                <ArrowUpRight className="flex-none text-muted" />
              )}
            </div>
          </Link>
        </Rise>
      );
    })}
  </div>
);

export const CourseList = ({ courses, student }: { courses: any[]; student: boolean }) => (
  <div className="panel">
    <table className="table">
      <thead>
        <tr>
          <th>Curso</th>
          <th className="hidden md:table-cell">Módulos</th>
          <th className="hidden sm:table-cell">Aulas</th>
          {student && <th>Progresso</th>}
        </tr>
      </thead>
      <tbody>
        {courses.map(c => (
          <tr key={c.id} className={tone(c.id)}>
            <td>
              <Link href={`/cursos/${c.id}`} className="flex items-center gap-3 hover:underline">
                <Cover
                  course={c}
                  className="!w-16 h-11 flex-none rounded-lg overflow-hidden [&>svg]:hidden [&>b]:!p-1.5 [&>b]:!text-sm"
                />
                <span className="min-w-0">
                  <b className="block break-words">{c.title}</b>
                  {student && <span className="block text-sm text-muted">{roomNames(c)}</span>}
                </span>
              </Link>
            </td>
            <td className="hidden md:table-cell tabular-nums">{c.modules.length}</td>
            <td className="hidden sm:table-cell tabular-nums">{lessonsOf(c).length}</td>
            {student && (
              <td className="w-1/3">
                <Progress done={doneOf(c)} total={lessonsOf(c).length} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const ClassroomCards = ({ rooms }: { rooms: any[] }) => (
  <div className="grid-cards">
    {rooms.map((r, i) => {
      const n = r._count.members;
      return (
        <Rise key={r.id} i={i}>
          <Link href={`/turmas/${r.id}`} className={`glow-card ${tone(r.id)}`}>
            <div className={`art p-4 h-28 flex items-start justify-between`}>
              <Arcs />
              <span className="grid place-items-center size-14 rounded-2xl bg-white/20 text-xl font-extrabold">
                {initials(r.name)}
              </span>
              {r._count.requests > 0 && (
                <span className="pill glass relative">
                  {plural(r._count.requests, 'pedido', 'pedidos')} para aprovar
                </span>
              )}
            </div>
            <div className="p-4 grid gap-3">
              <div>
                <h3 className="break-words">{r.name}</h3>
                <p className="text-sm text-muted line-clamp-1">
                  {r.description || 'Sem descrição'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users size={15} style={{ color: 'var(--glow)' }} />
                <b className="tabular-nums">
                  {n}
                  {r.capacity ? ` / ${r.capacity}` : ''}
                </b>
                <span className="text-muted">{n === 1 && !r.capacity ? 'aluno' : 'alunos'}</span>
              </div>
              {r.capacity && (
                <progress aria-label="Vagas ocupadas" className="bar" value={n} max={r.capacity} />
              )}
            </div>
          </Link>
        </Rise>
      );
    })}
  </div>
);

export const ActivityCards = ({ activities, teacher }: { activities: any[]; teacher: boolean }) => (
  <div className="grid-cards">
    {activities.map((a, i) => (
      <Rise key={a.id} i={i}>
        <Link
          href={`/atividades/${a.id}`}
          className={`glow-card ${tone(a.target.id)} p-4 !flex flex-col gap-3`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="art grid place-items-center size-12 rounded-2xl">
              <ClipboardList size={22} />
            </span>
            {!teacher && delivery(a.submittedAt, a.dueAt, a.grade, a.returned)}
          </div>
          <div className="mr-auto">
            <h3 className="break-words">{a.title}</h3>
            <p className="text-sm text-muted">{targetLabel(a.target)}</p>
          </div>
          <p className="flex items-center gap-2 text-sm mt-auto">
            <CalendarClock size={15} style={{ color: 'var(--glow)' }} />
            {a.dueAt ? `Prazo ${when(a.dueAt)}` : 'Sem prazo'}
          </p>
          {teacher && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted">Entregas</span>
                <b className="tabular-nums">
                  {a.sent} de {a.total}
                </b>
              </div>
              <progress aria-label="Entregas" className="bar" value={a.sent} max={a.total || 1} />
            </div>
          )}
        </Link>
      </Rise>
    ))}
  </div>
);

export const targetLabel = (t: { kind: string; name: string }) =>
  `${t.kind === 'COURSE' ? 'Curso' : 'Turma'}: ${t.name}`;

export const ActivityBlock = ({
  activities,
  teacher,
  action,
  empty,
}: {
  activities?: any[];
  teacher: boolean;
  action?: React.ReactNode;
  empty: string;
}) => (
  <section className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Atividades</h2>
      {action}
    </div>
    {!activities ? (
      <Loading count={2} />
    ) : activities.length === 0 ? (
      <Empty>{empty}</Empty>
    ) : (
      <ActivityCards activities={activities} teacher={teacher} />
    )}
  </section>
);

export const LiveCards = ({ list }: { list: any[] }) => (
  <div className="grid-cards">
    {list.map((s, i) => {
      const d = new Date(s.startsAt);
      return (
        <Rise key={s.id} i={i}>
          <Link
            href={`/ao-vivo/${s.id}`}
            className={`glow-card ${s.status === 'LIVE' ? 'tone-4' : s.status === 'ENDED' ? 'tone-1 opacity-75' : tone(s.classroomId)} !flex`}
          >
            <div className="art flex-none w-20 grid content-center justify-items-center py-4">
              <span className="text-xs uppercase font-semibold">
                {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
              </span>
              <b className="text-3xl font-[Manrope] leading-none">{d.getDate()}</b>
              <span className="text-xs">{hour(s.startsAt)}</span>
            </div>
            <div className="p-4 min-w-0 grid gap-1 content-center justify-items-start">
              {status(s.status)}
              <h3 className="break-words">{s.title}</h3>
              <p className="text-sm text-muted">{s.classroom.name}</p>
            </div>
          </Link>
        </Rise>
      );
    })}
  </div>
);

const kinds: Record<string, [typeof FileText, string]> = {
  pdf: [FileText, 'tone-4'],
  docx: [FileText, 'tone-1'],
  pptx: [Presentation, 'tone-3'],
  xlsx: [FileSpreadsheet, 'tone-2'],
  zip: [Archive, 'tone-5'],
  png: [FileImage, 'tone-0'],
  jpg: [FileImage, 'tone-0'],
  jpeg: [FileImage, 'tone-0'],
};

export const MaterialCards = ({ list }: { list: any[] }) => (
  <div className="grid-cards">
    {list.map((m, i) => {
      const ext = m.name.split('.').pop().toLowerCase();
      const [Icon, color] = kinds[ext] ?? [FileText, 'tone-0'];
      return (
        <Rise key={m.id} i={i}>
          <div className={`glow-card ${color} p-4 !flex flex-col gap-3`}>
            <div className="flex justify-between items-start">
              <span className="art grid place-items-center size-14 rounded-2xl">
                <Icon size={26} />
              </span>
              <span className="pill uppercase">{ext}</span>
            </div>
            <div className="min-w-0">
              <a href={m.url} target="_blank" className="link break-all">
                {m.name}
              </a>
              <p className="text-sm text-muted">
                {m.course} · {size(m.size)}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-auto">
              <Link
                href={`/aulas/${m.lessonId}`}
                className="pill mr-auto min-w-0 !whitespace-normal"
              >
                {m.lesson}
              </Link>
              <a href={m.url} target="_blank" className="icon-btn" aria-label={`Abrir ${m.name}`}>
                <Download size={18} />
              </a>
            </div>
          </div>
        </Rise>
      );
    })}
  </div>
);
