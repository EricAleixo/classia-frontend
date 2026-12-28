'use client';
import Link from 'next/link';
import {
  Archive,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  Radio,
  UserPlus,
  Users,
} from 'lucide-react';
import { doneOf, hour, initials, lessonsOf, plural, seed, tone, when } from '@/lib/format';
import { Rise } from './motion';
import { delivery, status } from './status';
import { Empty, Loading, Progress } from './ui';

// desenhos das capas sem imagem: anéis da marca, estante, páginas e degraus
const drawings = [
  <>
    <circle cx="236" cy="96" r="104" stroke="var(--t2)" strokeWidth="26" />
    <circle cx="236" cy="96" r="58" stroke="var(--t3)" strokeWidth="26" strokeDasharray="273 92" />
    <path d="M222 70l40 26-40 26z" fill="#FFC83D" />
  </>,
  <>
    {[74, 118, 96, 140, 84, 124, 104].map((h, i) => (
      <rect
        key={i}
        x={112 + i * 29}
        y={180 - h}
        width="23"
        height={h + 8}
        rx="3"
        fill={i === 3 ? '#FFC83D' : i % 3 === 1 ? 'var(--t3)' : 'var(--t2)'}
      />
    ))}
  </>,
  <>
    <rect
      x="196"
      y="22"
      width="104"
      height="138"
      rx="8"
      fill="var(--t2)"
      transform="rotate(12 248 90)"
    />
    <rect
      x="164"
      y="30"
      width="104"
      height="138"
      rx="8"
      fill="var(--t3)"
      transform="rotate(-6 216 100)"
    />
    <g stroke="var(--t1)" strokeWidth="7" strokeLinecap="round" transform="rotate(-6 216 100)">
      <path d="M182 58h48M182 80h68M182 102h68" />
    </g>
    <circle cx="246" cy="140" r="15" fill="#FFC83D" />
  </>,
  <>
    {[0, 1, 2, 3].map(i => (
      <rect
        key={i}
        x={116 + i * 52}
        y={142 - i * 32}
        width="52"
        height="200"
        fill={i % 2 ? 'var(--t3)' : 'var(--t2)'}
      />
    ))}
    <circle cx="298" cy="26" r="16" fill="#FFC83D" />
  </>,
];

export const Cover = ({ course, className = '' }: { course: any; className?: string }) =>
  course.coverUrl ? (
    <img src={course.coverUrl} alt="" className={`object-cover ${className}`} />
  ) : (
    <span aria-hidden className={`art ${tone(course.id)} block ${className}`}>
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMaxYMid slice"
        fill="none"
        className="absolute inset-0 size-full"
      >
        {drawings[Math.floor(seed(course.id) / 6) % drawings.length]}
      </svg>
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
          <Link href={`/cursos/${c.id}`} className="tile group">
            <Cover course={c} className="aspect-[16/9] w-full" />
            <span className="flex flex-col flex-1 gap-1 p-4">
              <span className="text-sm text-muted truncate">{roomNames(c) || 'Sem turma'}</span>
              <h3 className="break-words group-hover:underline underline-offset-3">{c.title}</h3>
              <span className="text-sm text-muted">
                {plural(c.modules.length, 'módulo', 'módulos')} · {plural(total, 'aula', 'aulas')}
              </span>
              {student && total > 0 && (
                <span className="mt-auto pt-3 grid gap-1">
                  <Progress done={done} total={total} />
                  <span className="text-sm text-muted">
                    {done === total ? (
                      <span className="flex items-center gap-1.5 text-success font-semibold">
                        <CheckCircle2 size={15} />
                        Curso concluído
                      </span>
                    ) : done ? (
                      `${done} de ${total} aulas concluídas`
                    ) : (
                      'Ainda não iniciado'
                    )}
                  </span>
                </span>
              )}
            </span>
          </Link>
        </Rise>
      );
    })}
  </div>
);

export const CourseList = ({ courses, student }: { courses: any[]; student: boolean }) => (
  <div className="panel overflow-hidden">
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
          <tr key={c.id}>
            <td>
              <Link href={`/cursos/${c.id}`} className="flex items-center gap-4 hover:underline">
                <Cover course={c} className="w-24 h-14 flex-none rounded-lg max-sm:hidden" />
                <span className="min-w-0">
                  <b className="block break-words">{c.title}</b>
                  <span className="block text-sm text-muted">{roomNames(c) || 'Sem turma'}</span>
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
          <Link href={`/turmas/${r.id}`} className={`tile group ${tone(r.id)} p-5 gap-4`}>
            <span className="flex items-start gap-3.5">
              <span className="art grid place-items-center size-13 flex-none rounded-xl font-display text-lg font-bold">
                {initials(r.name)}
              </span>
              <span className="min-w-0">
                <h3 className="break-words group-hover:underline underline-offset-3">{r.name}</h3>
                <span className="text-sm text-muted line-clamp-2">
                  {r.description || 'Sem descrição'}
                </span>
              </span>
            </span>
            <span className="mt-auto grid gap-2 border-t border-border pt-4">
              <span className="flex items-center gap-2 text-sm">
                <Users size={16} className="text-muted" />
                <span>
                  <b className="tabular-nums">{n}</b>
                  {r.capacity ? ` de ${r.capacity} vagas ocupadas` : n === 1 ? ' aluno' : ' alunos'}
                </span>
              </span>
              {r.capacity && (
                <progress aria-label="Vagas ocupadas" className="bar" value={n} max={r.capacity} />
              )}
              {r._count.requests > 0 && (
                <span className="pill warn justify-self-start">
                  <UserPlus size={14} />
                  {plural(r._count.requests, 'pedido', 'pedidos')} para aprovar
                </span>
              )}
            </span>
          </Link>
        </Rise>
      );
    })}
  </div>
);

export const ActivityList = ({ activities, teacher }: { activities: any[]; teacher: boolean }) => (
  <ul className="panel rows">
    {activities.map(a => (
      <li key={a.id}>
        <Link href={`/atividades/${a.id}`} className="row group">
          <span className="chip tone-3 size-11 rounded-xl max-sm:hidden">
            <ClipboardList size={20} />
          </span>
          <span className="min-w-0 mr-auto">
            <b className="block break-words group-hover:underline underline-offset-3">{a.title}</b>
            <span className="block text-sm text-muted">
              {targetLabel(a.target)} · {a.dueAt ? `Prazo: ${when(a.dueAt)}` : 'Sem prazo'}
            </span>
          </span>
          {teacher ? (
            <span className="w-28 sm:w-40 flex-none grid gap-1">
              <span className="text-sm tabular-nums">
                <b>{a.sent}</b> de {a.total} enviaram
              </span>
              <progress aria-label="Entregas" className="bar" value={a.sent} max={a.total || 1} />
            </span>
          ) : (
            delivery(a.submittedAt, a.dueAt, a.grade, a.returned)
          )}
          <ChevronRight size={18} className="flex-none text-muted max-sm:hidden" />
        </Link>
      </li>
    ))}
  </ul>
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
  <section className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Atividades</h2>
      {action}
    </div>
    {!activities ? (
      <Loading count={2} />
    ) : activities.length === 0 ? (
      <Empty icon={ClipboardList}>{empty}</Empty>
    ) : (
      <ActivityList activities={activities} teacher={teacher} />
    )}
  </section>
);

export const DateBlock = ({ at, className = '' }: { at: string; className?: string }) => {
  const d = new Date(at);
  return (
    <span
      className={`grid content-center justify-items-center size-13 flex-none rounded-xl bg-secondary leading-none ${className}`}
    >
      <b className="font-display text-xl leading-none">{d.getDate()}</b>
      <span className="text-xs mt-1">
        {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
      </span>
    </span>
  );
};

// aula no ar: é o destaque da página onde aparece
export const LiveBanner = ({ session: s }: { session: any }) => (
  <Link href={`/ao-vivo/${s.id}`} className="hero flex flex-wrap items-center gap-4 p-5">
    <span className="grid place-items-center size-12 flex-none rounded-xl bg-[#C2413A]">
      <Radio size={22} />
    </span>
    <span className="min-w-0 mr-auto">
      <span className="soft block text-sm">Ao vivo agora · {s.classroom.name}</span>
      <b className="block break-words font-display text-lg leading-snug">{s.title}</b>
    </span>
    <span className="btn accent">Entrar na aula</span>
  </Link>
);

export const LiveList = ({ list }: { list: any[] }) => (
  <ul className="panel rows">
    {list.map(s => (
      <li key={s.id}>
        <Link href={`/ao-vivo/${s.id}`} className="row group">
          <DateBlock at={s.startsAt} />
          <span className="min-w-0 mr-auto">
            <b className="block break-words group-hover:underline underline-offset-3">{s.title}</b>
            <span className="block text-sm text-muted">
              {new Date(s.startsAt).toLocaleDateString('pt-BR', { weekday: 'long' })},{' '}
              {hour(s.startsAt)} · {s.classroom.name}
            </span>
          </span>
          {status(s.status)}
          <ChevronRight size={18} className="flex-none text-muted max-sm:hidden" />
        </Link>
      </li>
    ))}
  </ul>
);

const kinds: Record<string, [typeof FileText, string]> = {
  pdf: [FileText, 'tone-4'],
  docx: [FileText, 'tone-1'],
  pptx: [Presentation, 'tone-3'],
  xlsx: [FileSpreadsheet, 'tone-0'],
  zip: [Archive, 'tone-5'],
  png: [FileImage, 'tone-2'],
  jpg: [FileImage, 'tone-2'],
  jpeg: [FileImage, 'tone-2'],
};

export function FileChip({ name }: { name: string }) {
  const [Icon, color] = kinds[name.split('.').pop()!.toLowerCase()] ?? [FileText, 'tone-5'];
  return (
    <span className={`chip ${color} size-11 rounded-xl`}>
      <Icon size={20} />
    </span>
  );
}
