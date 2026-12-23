'use client';
import { ask } from './confirm';
import { useState } from 'react';
import { Film, Trash2 } from 'lucide-react';
import { api, useLoad } from '@/lib/api';
import { size, tone, when } from '@/lib/format';
import { Button, Rise } from './motion';
import Select, { Option } from './select';
import { Form, Modal, Empty, Loading } from './ui';
import { toast } from './toast';

export const recordingOptions = (list: any[]): Option[] =>
  list.map(r => ({ value: r.id, label: `${r.title} · ${when(r.createdAt)}` }));

export const attach = (lessonId: string, recordingId: string) =>
  api(`lessons/${lessonId}/recording`, 'POST', { recordingId });

// ligar a gravação a uma aula: que já existe ou uma nova, criada como rascunho
function UseInLesson({ recording }: { recording: any }) {
  const courses = useLoad<any[]>('courses');
  const [courseId, setCourse] = useState('');
  const current = courseId || courses.data?.[0]?.id;
  const course = useLoad(current ? `courses/${current}` : null);
  const modules = course.data && course.data.id === current ? course.data.modules : [];
  return (
    <Form
      submit="Usar nesta aula"
      done="Gravação ligada à aula."
      onSubmit={async d => {
        const [kind, id] = String(d.get('target') ?? '').split(':');
        if (!id) throw new Error('Escolha a aula. O curso precisa ter um módulo.');
        const lessonId =
          kind === 'lesson'
            ? id
            : (await api(`modules/${id}/lessons`, 'POST', { title: recording.title.slice(0, 120) }))
                .id;
        await attach(lessonId, recording.id);
      }}
    >
      <div className="grid gap-1.5">
        <span className="font-semibold text-sm">Curso</span>
        <Select
          label="Curso"
          value={current ?? ''}
          onChange={setCourse}
          options={courses.data?.map(c => ({ value: c.id, label: c.title })) ?? []}
        />
      </div>
      <div className="grid gap-1.5">
        <span className="font-semibold text-sm">Aula</span>
        <Select
          key={modules.map((m: any) => m.id).join()}
          name="target"
          label="Aula"
          options={modules.flatMap((m: any) => [
            { value: `new:${m.id}`, label: `+ Nova aula em ${m.title}` },
            ...m.lessons.map((l: any) => ({
              value: `lesson:${l.id}`,
              label: `${m.title} › ${l.title} (troca o vídeo)`,
            })),
          ])}
        />
      </div>
    </Form>
  );
}

export function Recordings({ liveId, refresh = 0 }: { liveId?: string; refresh?: number }) {
  const { data, error, reload } = useLoad<any[]>(
    refresh ? `recordings?v=${refresh}` : 'recordings',
  );
  const list = liveId ? data?.filter(r => r.sessionId === liveId) : data;
  if (error)
    return (
      <p role="alert" className="note bad">
        {error}
      </p>
    );
  if (!list) return <Loading count={2} />;
  if (!list.length)
    return <Empty>Nenhuma gravação salva. Grave uma aula ao vivo e ela aparece aqui.</Empty>;
  return (
    <div className="grid-cards">
      {list.map((r, i) => (
        <Rise key={r.id} i={i}>
          <div className={`glow-card ${tone(r.id)} !flex flex-col`}>
            <video
              src={r.url}
              controls
              preload="metadata"
              className="w-full aspect-video bg-black"
            />
            <div className="p-4 flex flex-col gap-3 flex-1">
              <div className="min-w-0 mr-auto">
                <h3 className="break-words flex items-center gap-2">
                  <Film size={16} className="flex-none" />
                  {r.title}
                </h3>
                <p className="text-sm text-muted">
                  {when(r.createdAt)} · {size(r.size)}
                  {r.session && ` · ${r.session.classroom.name}`}
                </p>
              </div>
              <div className="flex items-center gap-2 mt-auto">
                <Modal label="Usar em uma aula" icon={Film} color="tone-5" ghost hint={r.title}>
                  <UseInLesson recording={r} />
                </Modal>
                <Button
                  className="icon-btn ml-auto"
                  aria-label={`Excluir ${r.title}`}
                  onClick={async () => {
                    if (
                      await ask({
                        title: 'Excluir gravação',
                        text: `Excluir “${r.title}”? As aulas que já usam o vídeo continuam com ele.`,
                        action: 'Excluir',
                        danger: true,
                      })
                    )
                      await api(`recordings/${r.id}`, 'DELETE').then(
                        () => {
                          toast('Gravação excluída.');
                          reload();
                        },
                        e => toast(e.message, false),
                      );
                  }}
                >
                  <Trash2 size={17} />
                </Button>
              </div>
            </div>
          </div>
        </Rise>
      ))}
    </div>
  );
}
