'use client';
import { ask } from '@/components/confirm';
import { useParams, useRouter } from 'next/navigation';
import { EditActivity } from '@/components/actions';
import { useEffect } from 'react';
import { Download, FileText, Trash2 } from 'lucide-react';
import { toast } from '@/components/toast';
import { Me, api, useLoad } from '@/lib/api';
import { size, when } from '@/lib/format';
import { delivery, gradeText } from '@/components/status';
import Grade from '@/components/grade';
import { targetLabel } from '@/components/cards';
import { Avatar, Button } from '@/components/motion';
import { Failure, Loading, PageHeader, Panel, Shell, Upload } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <Activity me={me} />}</Shell>;
}

function Activity({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad(`activities/${id}`);
  const teacher = me.role !== 'STUDENT';
  const router = useRouter();
  // o professor vê novas entregas sem recarregar a página
  useEffect(() => {
    if (!teacher) return;
    const t = setInterval(reload, 15000);
    return () => clearInterval(t);
  }, [teacher, reload]);
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading count={1} />;
  const file = (f: any) => (
    <a href={f.url} target="_blank" className="link break-all">
      <Download size={16} className="flex-none" />
      {f.name}
    </a>
  );
  const sent = data.students?.filter((s: any) => s.submission).length;
  return (
    <>
      <PageHeader
        crumbs={[['/atividades', 'Atividades']]}
        title={data.title}
        subtitle={`${targetLabel(data.target)} · ${data.dueAt ? `Prazo: ${when(data.dueAt)}` : 'Sem prazo'}`}
      >
        {!teacher &&
          delivery(
            data.submission?.submittedAt,
            data.dueAt,
            data.submission?.grade,
            !!data.submission?.returnedAt,
          )}
        {teacher && (
          <>
            <EditActivity activity={data} onDone={reload} />
            <Button
              className="btn danger"
              onClick={async () => {
                if (
                  await ask({
                    title: 'Excluir atividade',
                    text: `Excluir “${data.title}”? Os arquivos, as entregas e as notas são apagados. Não dá para desfazer.`,
                    action: 'Excluir',
                    danger: true,
                  })
                )
                  await api(`activities/${id}`, 'DELETE').then(
                    () => {
                      toast('Atividade excluída.');
                      router.push('/atividades');
                    },
                    e => toast(e.message, false),
                  );
              }}
            >
              <Trash2 size={16} />
              Excluir atividade
            </Button>
          </>
        )}
      </PageHeader>
      {data.description && (
        <Panel title="Instruções">
          <p className="panel-body whitespace-pre-line">{data.description}</p>
        </Panel>
      )}
      {(teacher || data.files.length > 0) && (
        <Panel title="Arquivos da atividade">
          {data.files.length > 0 && (
            <ul className="p-2">
              {data.files.map((f: any) => (
                <li key={f.id} className="row">
                  <FileText size={20} className="flex-none text-primary" />
                  <a href={f.url} target="_blank" className="link mr-auto min-w-0 break-all">
                    {f.name}
                  </a>
                  <span className="text-xs text-muted whitespace-nowrap">{size(f.size)}</span>
                  <a
                    href={f.url}
                    target="_blank"
                    className="icon-btn"
                    aria-label={`Baixar ${f.name}`}
                  >
                    <Download size={17} />
                  </a>
                  {teacher && (
                    <Button
                      className="icon-btn"
                      aria-label={`Remover ${f.name}`}
                      onClick={async () => {
                        if (
                          await ask({
                            title: 'Remover arquivo',
                            text: `Remover ${f.name}?`,
                            action: 'Remover',
                            danger: true,
                          })
                        )
                          await api(`activities/${id}/files/${f.id}`, 'DELETE').then(
                            () => {
                              toast('Arquivo removido.');
                              reload();
                            },
                            e => toast(e.message, false),
                          );
                      }}
                    >
                      <Trash2 size={17} />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {teacher && (
            <div className="panel-body">
              <Upload
                path={`activities/${id}/files`}
                onDone={reload}
                accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.zip"
                hint="Anexe o enunciado, uma lista ou um modelo"
              />
            </div>
          )}
        </Panel>
      )}
      {teacher ? (
        <Panel
          title="Entregas"
          action={
            <span className="text-sm text-muted">
              {sent} de {data.students.length} enviaram
            </span>
          }
        >
          {data.students.length === 0 ? (
            <p className="panel-body text-muted">Ainda não há alunos para entregar.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Situação</th>
                  <th className="hidden md:table-cell">Enviado em</th>
                  <th className="hidden sm:table-cell">Arquivo</th>
                  <th className="!text-right">Nota</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s: any) => (
                  <tr key={s.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} url={s.avatarUrl} className="hidden sm:grid" />
                        <div className="min-w-0">
                          {s.name}
                          <span className="block sm:hidden">
                            {s.submission && file(s.submission)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {delivery(
                        s.submission?.submittedAt,
                        data.dueAt,
                        null,
                        !!s.submission?.returnedAt,
                      )}
                    </td>
                    <td className="hidden md:table-cell tabular-nums">
                      {s.submission ? when(s.submission.submittedAt) : '—'}
                    </td>
                    <td className="hidden sm:table-cell">
                      {s.submission ? file(s.submission) : '—'}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        {s.submission ? (
                          <>
                            {s.submission.grade !== null && (
                              <b className="text-lg tabular-nums">
                                {gradeText(s.submission.grade)}
                              </b>
                            )}
                            <Grade activityId={id} student={s} onDone={reload} />
                          </>
                        ) : (
                          '—'
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      ) : (
        <Panel title="Sua entrega">
          <div className="panel-body grid gap-4">
            {data.submission?.grade != null && (
              <div className="art tone-2 rounded-2xl p-5 flex flex-wrap items-center gap-5">
                <b className="text-5xl font-[Manrope] tabular-nums">
                  {gradeText(data.submission.grade)}
                </b>
                <div className="min-w-0">
                  <p className="font-semibold">Sua nota</p>
                  <p className="opacity-90 whitespace-pre-line">
                    {data.submission.feedback || 'Sem comentário.'}
                  </p>
                </div>
              </div>
            )}
            {data.submission && (
              <div className="note flex flex-wrap items-center gap-3">
                <FileText size={20} className="flex-none" />
                <div className="mr-auto min-w-0">
                  {file(data.submission)}
                  <p className="text-sm text-muted">
                    {size(data.submission.size)} · enviado em {when(data.submission.submittedAt)}
                  </p>
                </div>
              </div>
            )}
            {data.submission && data.submission.grade == null && data.submission.feedback && (
              <div className={data.submission.returnedAt ? 'note bad' : 'note'}>
                <p className="font-semibold">
                  {data.submission.returnedAt
                    ? 'O professor devolveu para ajustes'
                    : 'Comentário do professor'}
                </p>
                <p className="whitespace-pre-line">{data.submission.feedback}</p>
              </div>
            )}
            {data.submission?.grade == null && (
              <Upload
                path={`activities/${id}/submission`}
                onDone={reload}
                accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.zip"
                hint={
                  data.submission
                    ? 'Enviar outro arquivo substitui o atual'
                    : 'PDF, DOCX, PPTX, XLSX, imagem ou ZIP'
                }
              />
            )}
          </div>
        </Panel>
      )}
    </>
  );
}
