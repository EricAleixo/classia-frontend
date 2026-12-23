'use client';
import { ask } from '@/components/confirm';
import { Button } from '@/components/motion';
import { useParams, useRouter } from 'next/navigation';
import { EditLive } from '@/components/actions';
import { toast } from '@/components/toast';
import { useEffect, useState } from 'react';
import { Me, api, useLoad } from '@/lib/api';
import { Failure, Loading, PageHeader, Shell } from '@/components/ui';
import {
  CalendarDays,
  Check,
  Clock,
  LogIn,
  Play,
  Radio,
  Square,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { status } from '@/components/status';
import Room from '@/components/room';
import Recorder from '@/components/recorder';
import { Recordings } from '@/components/recordings';

export default function Page() {
  return <Shell>{me => <Live me={me} />}</Shell>;
}

function Live({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad(`live/${id}`);
  const [conn, setConn] = useState(false);
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(0);
  const rooms = useLoad<any[]>('classrooms');
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(reload, 10000);
    return () => clearInterval(t);
  }, [reload]);
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading count={1} />;
  const teacher = me.role !== 'STUDENT';
  const run = (f: () => Promise<unknown>) =>
    f()
      .then(reload)
      .catch(e => setMsg(e.message));
  const live = data.status === 'LIVE',
    ended = data.status === 'ENDED',
    inside = conn && live;
  const start = new Date(data.startsAt),
    step = ['SCHEDULED', 'LIVE', 'ENDED'].indexOf(data.status);
  const enter = () =>
    run(async () => {
      setMsg('');
      await api('classrooms');
      setConn(true);
    });
  const finish = async () => {
    if (
      await ask({
        title: 'Encerrar aula',
        text: 'Encerrar a aula para todos?',
        action: 'Encerrar',
        danger: true,
      })
    )
      run(async () => {
        await api(`live/${id}/end`, 'POST');
        setConn(false);
      });
  };
  const remove = async () => {
    const ok = await ask({
      title: 'Excluir aula',
      text: `Excluir “${data.title}”? Ela sai do calendário. As gravações salvas continuam.`,
      action: 'Excluir',
      danger: true,
    });
    if (ok)
      await api(`live/${id}`, 'DELETE').then(
        () => {
          toast('Aula excluída.');
          router.push('/ao-vivo');
        },
        e => setMsg(e.message),
      );
  };
  // o palco diz em que pé a aula está e mostra a única ação principal do momento
  const [Icon, headline, help] = ended
    ? [
        Check,
        'Aula encerrada',
        teacher
          ? 'As gravações salvas ficam logo abaixo.'
          : 'Se o professor publicar a gravação, ela aparece no curso.',
      ]
    : live
      ? [
          Radio,
          'A aula está no ar',
          teacher
            ? 'Entre na sala para falar com a turma.'
            : 'Entre na sala para assistir e conversar.',
        ]
      : [
          Clock,
          teacher ? 'Tudo pronto para começar?' : 'A aula ainda não começou',
          teacher
            ? 'Ao iniciar, os alunos já podem entrar na sala.'
            : 'Esta página atualiza sozinha quando o professor iniciar.',
        ];

  return (
    <>
      <PageHeader
        crumbs={[['/ao-vivo', 'Ao vivo']]}
        title={data.title}
        subtitle={data.course ? `Curso: ${data.course}` : undefined}
      >
        {status(data.status)}
      </PageHeader>
      {msg && (
        <p role="alert" className="note bad">
          {msg}
        </p>
      )}
      <div
        className={`grid gap-4 items-start ${inside ? '' : 'xl:grid-cols-[minmax(0,1fr)_23rem]'}`}
      >
        <div className="grid gap-4 min-w-0">
          {inside ? (
            <Room
              id={id}
              onEnd={teacher ? finish : undefined}
              onLeave={m => {
                setConn(false);
                setMsg(m ?? '');
                reload();
              }}
            />
          ) : (
            <section className="next-head rounded-3xl border border-border min-h-80 md:min-h-[26rem] grid place-items-center text-center p-6 relative overflow-hidden">
              <Video
                aria-hidden
                className="absolute -right-10 -bottom-12 size-64 opacity-[.07] -rotate-12"
                strokeWidth={1.2}
              />
              <div className="relative grid gap-4 justify-items-center">
                <span
                  className={`art ${live ? 'tone-4' : ended ? 'tone-2' : 'tone-0'} grid place-items-center size-20 rounded-full`}
                >
                  <Icon size={34} />
                </span>
                <div>
                  <h2 className="!text-2xl md:!text-3xl">{headline}</h2>
                  <p className="opacity-80 mt-1">{help}</p>
                </div>
                {teacher && data.status === 'SCHEDULED' && (
                  <Button
                    className="btn light"
                    onClick={() => run(() => api(`live/${id}/start`, 'POST'))}
                  >
                    <Play size={18} />
                    Iniciar aula
                  </Button>
                )}
                {live && (
                  <Button className="btn light" onClick={enter}>
                    <LogIn size={18} />
                    Entrar na sala
                  </Button>
                )}
              </div>
            </section>
          )}
          {teacher && (
            <section className="rounded-3xl bg-card border border-border p-5 md:p-6 grid gap-4">
              <Recorder
                title={data.title}
                liveId={id}
                ended={ended}
                onSaved={() => setSaved(n => n + 1)}
              />
              <Recordings liveId={id} refresh={saved} />
            </section>
          )}
        </div>

        <aside className="grid gap-4 min-w-0 md:grid-cols-2 xl:grid-cols-1 items-start">
          <section className="rounded-3xl bg-card border border-border p-5 grid gap-4">
            <ol aria-label="Andamento da aula" className="grid grid-cols-3 gap-2 text-xs">
              {['Agendada', 'Ao vivo', 'Encerrada'].map((label, i) => (
                <li
                  key={label}
                  aria-current={i === step ? 'step' : undefined}
                  className="grid gap-1.5"
                >
                  <span className={`h-1.5 rounded-full ${i <= step ? 'seg-a' : 'hatch'}`} />
                  <span className={i === step ? 'font-semibold' : 'text-muted'}>{label}</span>
                </li>
              ))}
            </ol>
            <ul className="grid gap-3">
              {(
                [
                  [
                    CalendarDays,
                    'tone-1',
                    'Data',
                    start.toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    }),
                  ],
                  [
                    Clock,
                    'tone-3',
                    'Horário',
                    start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                  ],
                  [Users, 'tone-0', 'Turmas', data.classroom.name],
                ] as const
              ).map(([I, color, label, value]) => (
                <li key={label} className="flex items-center gap-3">
                  <span
                    className={`art ${color} grid place-items-center size-10 flex-none rounded-xl`}
                  >
                    <I size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-muted">{label}</span>
                    <b className="block break-words text-sm first-letter:uppercase">{value}</b>
                  </span>
                </li>
              ))}
            </ul>
            {data.description && (
              <p className="whitespace-pre-line text-sm border-t border-border pt-3">
                {data.description}
              </p>
            )}
            {teacher && live && !inside && (
              <Button className="btn danger" onClick={finish}>
                <Square size={16} />
                Encerrar aula
              </Button>
            )}
            {teacher && (
              <div className="grid gap-2 border-t border-border pt-4">
                {!ended && rooms.data && (
                  <EditLive session={data} rooms={rooms.data} onDone={reload} />
                )}
                <Button className="btn danger" onClick={remove}>
                  <Trash2 size={16} />
                  Excluir aula
                </Button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
