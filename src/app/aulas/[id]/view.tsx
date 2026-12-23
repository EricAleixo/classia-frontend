'use client';
import { ask } from '@/components/confirm';
import { Button } from '@/components/motion';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CSSProperties, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Me, api, useLoad } from '@/lib/api';
import {
  Empty,
  Failure,
  Form,
  Loading,
  PageHeader,
  Panel,
  Progress,
  Shell,
  Upload,
} from '@/components/ui';
import { toast } from '@/components/toast';
import Pdf from '@/components/pdf';
import Select from '@/components/select';
import { attach, recordingOptions } from '@/components/recordings';

export default function Page() {
  return <Shell>{me => <Lesson me={me} />}</Shell>;
}

function Lesson({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad(`lessons/${id}`);
  const [split, setSplit] = useState(55);
  const [wide, setWide] = useState(false);
  const [pick, setPick] = useState(0);
  const [done, setDone] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState('aula');
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef(0);
  const course = useLoad(data ? `courses/${data.courseId}` : null);
  const recordings = useLoad<any[]>(me.role === 'STUDENT' ? null : 'recordings');
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading count={1} />;
  const student = me.role === 'STUDENT';
  const completed = done || !!data.progress?.completed;
  const pdfs = data.materials.filter((m: any) => m.mimeType === 'application/pdf');
  const keep = (extra = {}) => {
    if (!student) return Promise.resolve();
    last.current = Date.now();
    return api(`lessons/${id}/progress`, 'PUT', {
      seconds: Math.floor(video.current?.currentTime ?? data.progress?.seconds ?? 0),
      ...extra,
    }).catch(() => {});
  };
  const all = course.data?.modules.flatMap((m: any) => m.lessons) ?? [];
  const at = all.findIndex((l: any) => l.id === id);
  const prev = at > 0 ? all[at - 1] : undefined,
    next = at >= 0 ? all[at + 1] : undefined;
  const fail = (e: Error) => toast(e.message, false);
  return (
    <>
      <PageHeader
        crumbs={[
          ['/cursos', 'Cursos'],
          [`/cursos/${data.courseId}`, course.data?.title ?? 'Curso'],
        ]}
        title={data.title}
        subtitle={at >= 0 ? `Aula ${at + 1} de ${all.length}` : undefined}
      >
        {student ? (
          completed && (
            <span className="pill ok">
              <CheckCircle2 size={14} />
              Concluída
            </span>
          )
        ) : (
          <span className={data.published ? 'pill ok' : 'pill'}>
            {data.published ? 'Publicada' : 'Rascunho'}
          </span>
        )}
      </PageHeader>
      <div className="grid gap-5 items-start xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 content-start">
          {data.description && <p className="whitespace-pre-line">{data.description}</p>}
          <div role="tablist" className="tabs">
            {[
              ['aula', 'Aula'],
              ['materiais', `Materiais (${data.materials.length})`],
              ...(me.role !== 'STUDENT' ? [['gerenciar', 'Vídeo e publicação']] : []),
            ].map(([k, t]) => (
              <Button
                key={k}
                role="tab"
                aria-selected={tab === k}
                className="tab"
                onClick={() => {
                  keep();
                  setTab(k);
                }}
              >
                {t}
              </Button>
            ))}
          </div>
          <div className={tab === 'aula' ? 'grid gap-4' : 'hidden'}>
            <div
              className="grid gap-4 2xl:grid-cols-[var(--cols)]"
              style={
                {
                  '--cols': wide || !pdfs.length ? '1fr' : `${split}fr ${100 - split}fr`,
                } as CSSProperties
              }
            >
              <div className={wide ? 'hidden' : 'grid gap-2 content-start min-w-0'}>
                {data.videoUrl ? (
                  <>
                    <video
                      ref={video}
                      src={data.videoUrl}
                      controls
                      playsInline
                      className="w-full rounded-2xl bg-black"
                      onLoadedMetadata={e => {
                        e.currentTarget.currentTime = data.progress?.seconds ?? 0;
                      }}
                      onTimeUpdate={() => {
                        if (Date.now() - last.current > 10000) keep();
                      }}
                      onPause={() => keep()}
                    />
                    <div className="flex items-center justify-end gap-2 text-sm text-muted">
                      Velocidade{' '}
                      <Select
                        float
                        label="Velocidade"
                        value={String(speed)}
                        className="w-28"
                        options={[0.75, 1, 1.25, 1.5, 2].map(v => ({
                          value: String(v),
                          label: `${v}x`,
                        }))}
                        onChange={x => {
                          const v = Number(x);
                          setSpeed(v);
                          if (video.current) video.current.playbackRate = v;
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <Empty
                    action={
                      !student && (
                        <Button className="btn" onClick={() => setTab('gerenciar')}>
                          Enviar vídeo
                        </Button>
                      )
                    }
                  >
                    Esta aula ainda não tem vídeo.
                  </Empty>
                )}
              </div>
              {pdfs.length > 0 && (
                <div className="card min-w-0 grid gap-3 content-start">
                  <Select
                    float
                    label="Documento"
                    value={String(pick)}
                    onChange={v => setPick(Number(v))}
                    options={pdfs.map((m: any, i: number) => ({ value: String(i), label: m.name }))}
                  />
                  <Button className="btn ghost" onClick={() => setWide(!wide)}>
                    {wide ? (
                      <>
                        <Minimize2 size={18} />
                        Mostrar o vídeo
                      </>
                    ) : (
                      <>
                        <Maximize2 size={18} />
                        Expandir documento
                      </>
                    )}
                  </Button>
                  <Pdf url={pdfs[pick].url} />
                </div>
              )}
            </div>
            {pdfs.length > 0 && !wide && (
              <label className="hidden 2xl:flex items-center gap-2 text-sm text-muted">
                Largura do vídeo{' '}
                <input
                  className="accent-primary"
                  type="range"
                  min={30}
                  max={75}
                  value={split}
                  onChange={e => setSplit(Number(e.target.value))}
                />
              </label>
            )}
            <nav aria-label="Navegação entre aulas" className="flex flex-wrap items-center gap-3">
              {prev && (
                <Link href={`/aulas/${prev.id}`} className="btn ghost" title={prev.title}>
                  <ChevronLeft size={18} />
                  Anterior
                </Link>
              )}
              {student && (
                <Button
                  className="btn"
                  disabled={completed}
                  onClick={async () => {
                    try {
                      await api(`lessons/${id}/progress`, 'PUT', {
                        seconds: Math.floor(
                          video.current?.currentTime ?? data.progress?.seconds ?? 0,
                        ),
                        completed: true,
                      });
                      setDone(true);
                      toast('Aula concluída.');
                      reload();
                    } catch (e) {
                      fail(e as Error);
                    }
                  }}
                >
                  <CheckCircle2 size={18} />
                  {completed ? 'Aula concluída' : 'Marcar como concluída'}
                </Button>
              )}
              {next && (
                <Link
                  href={`/aulas/${next.id}`}
                  className="btn ghost ml-auto"
                  title={next.title}
                  onClick={() => keep()}
                >
                  Próxima aula
                  <ChevronRight size={18} />
                </Link>
              )}
            </nav>
          </div>
          {tab === 'materiais' && (
            <>
              {me.role !== 'STUDENT' && (
                <Upload
                  path={`lessons/${id}/files`}
                  onDone={reload}
                  accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.zip"
                  hint="PDF, DOCX, PPTX, XLSX, imagem ou ZIP"
                />
              )}
              {data.materials.length === 0 ? (
                <Empty>Esta aula ainda não tem materiais.</Empty>
              ) : (
                <ul className="card !p-2">
                  {data.materials.map((m: any) => (
                    <li key={m.id} className="row">
                      <FileText size={20} className="flex-none text-primary" />
                      <a className="link mr-auto min-w-0 break-all" href={m.url} target="_blank">
                        {m.name}
                      </a>
                      <a
                        href={m.url}
                        target="_blank"
                        className="icon-btn"
                        aria-label={`Abrir ${m.name}`}
                      >
                        <Download size={18} />
                      </a>
                      {!student && (
                        <Button
                          className="btn danger"
                          aria-label={`Excluir ${m.name}`}
                          onClick={async () => {
                            if (
                              await ask({
                                title: 'Excluir material',
                                text: `Excluir ${m.name}?`,
                                action: 'Excluir',
                                danger: true,
                              })
                            )
                              await api(`materials/${m.id}`, 'DELETE').then(() => {
                                setPick(0);
                                toast('Material excluído.');
                                reload();
                              }, fail);
                          }}
                        >
                          Excluir
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {tab === 'gerenciar' && (
            <div className="card grid gap-4">
              <Upload
                path={`lessons/${id}/files`}
                onDone={reload}
                accept=".mp4,.webm"
                hint={
                  data.videoUrl
                    ? 'Enviar outro vídeo substitui o atual (MP4 H.264 ou WebM)'
                    : 'MP4 (H.264) ou WebM'
                }
              />
              {!!recordings.data?.length && (
                <Form
                  submit="Usar esta gravação"
                  done="Gravação ligada à aula."
                  onSubmit={async d => {
                    await attach(id, String(d.get('recording')));
                    reload();
                  }}
                >
                  <div className="grid gap-1.5">
                    <span className="font-semibold text-sm">
                      Ou escolha uma gravação de aula ao vivo
                    </span>
                    <Select
                      name="recording"
                      label="Gravação"
                      options={recordingOptions(recordings.data)}
                    />
                  </div>
                </Form>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted">
                  {data.published
                    ? 'Os alunos já podem ver esta aula.'
                    : 'Só você vê esta aula enquanto ela é rascunho.'}
                </p>
                <Button
                  className={data.published ? 'btn ghost' : 'btn'}
                  onClick={() =>
                    api(`lessons/${id}`, 'PATCH', { published: !data.published }).then(() => {
                      toast(data.published ? 'Aula voltou para rascunho.' : 'Aula publicada.');
                      reload();
                      course.reload();
                    }, fail)
                  }
                >
                  {data.published ? 'Voltar para rascunho' : 'Publicar aula'}
                </Button>
              </div>
            </div>
          )}
        </div>
        {all.length > 0 && (
          <Panel title="Conteúdo do curso">
            {student && (
              <div className="px-4 pt-3">
                <Progress
                  done={
                    all.filter((l: any) => l.progress[0]?.completed || (l.id === id && done)).length
                  }
                  total={all.length}
                />
              </div>
            )}
            <div className="p-2 max-h-[70vh] overflow-y-auto">
              {course.data.modules.map((m: any) => (
                <div key={m.id}>
                  <p className="px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                    {m.title}
                  </p>
                  {m.lessons.map((l: any) => (
                    <Link
                      key={l.id}
                      href={`/aulas/${l.id}`}
                      aria-current={l.id === id ? 'page' : undefined}
                      className="row !justify-start"
                      onClick={() => keep()}
                    >
                      {student &&
                        (l.progress[0]?.completed || (l.id === id && done) ? (
                          <CheckCircle2
                            size={17}
                            className="flex-none text-success"
                            aria-label="Concluída"
                          />
                        ) : (
                          <Circle
                            size={17}
                            className="flex-none text-muted"
                            aria-label="Não concluída"
                          />
                        ))}
                      <span className="min-w-0 mr-auto break-words">{l.title}</span>
                      {!student && !l.published && <span className="pill">Rascunho</span>}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
