'use client';
import { useState } from 'react';
import { Film, UploadCloud } from 'lucide-react';
import { api, upload, useLoad } from '@/lib/api';
import { attach, recordingOptions } from './recordings';
import Select from './select';
import Switch from './switch';
import VideoPicker from './video-picker';
import { Form, Modal } from './ui';
import { toast } from './toast';

function LessonForm({ moduleId, onDone }: { moduleId: string; onDone: () => void }) {
  const [source, setSource] = useState('arquivo');
  const [file, setFile] = useState<File>();
  const [pct, setPct] = useState<number>();
  const recordings = useLoad<any[]>('recordings');
  return (
    <Form
      submit="Criar aula"
      done="Aula criada como rascunho."
      onSubmit={async d => {
        const lesson = await api(`modules/${moduleId}/lessons`, 'POST', {
          title: d.get('title'),
          description: d.get('description'),
        });
        // a aula já existe: se só o vídeo falhar, avisa sem pedir para criar de novo
        try {
          if (source === 'arquivo' && file) {
            setPct(0);
            await upload(`lessons/${lesson.id}/files`, file, setPct);
          }
          if (source === 'gravacao' && d.get('recording'))
            await attach(lesson.id, String(d.get('recording')));
        } catch (e) {
          toast(`Aula criada sem o vídeo. ${(e as Error).message}`, false);
        }
        setPct(undefined);
        onDone();
      }}
    >
      <label>
        Título
        <input
          name="title"
          required
          minLength={2}
          placeholder="Ex.: Equações do 2º grau"
          className="field"
        />
      </label>
      <label>
        Descrição (opcional)
        <textarea name="description" className="field" />
      </label>
      <div className="grid gap-2 min-w-0">
        <span className="font-semibold text-sm">Vídeo (opcional)</span>
        <Switch
          label="Origem do vídeo"
          value={source}
          onChange={setSource}
          options={[
            { value: 'arquivo', label: 'Enviar arquivo', icon: UploadCloud },
            { value: 'gravacao', label: 'Usar gravação', icon: Film },
          ]}
        />
        {source === 'arquivo' ? (
          <VideoPicker file={file} onFile={setFile} />
        ) : recordings.data?.length ? (
          <Select name="recording" label="Gravação" options={recordingOptions(recordings.data)} />
        ) : (
          <p className="note">Você ainda não tem gravações salvas.</p>
        )}
      </div>
      {pct !== undefined && (
        <div role="status">
          <progress aria-label="Envio do vídeo" className="bar" max={100} value={pct} />
          <p className="text-sm text-muted">{pct < 100 ? `Enviando ${pct}%` : 'Processando…'}</p>
        </div>
      )}
    </Form>
  );
}

export const NewLesson = ({
  module,
  onDone,
}: {
  module: { id: string; title: string };
  onDone: () => void;
}) => (
  <Modal
    label="Nova aula"
    icon={Film}
    color="tone-1"
    trigger="Adicionar aula"
    ghost
    hint={`No módulo ${module.title}.`}
  >
    <LessonForm moduleId={module.id} onDone={onDone} />
  </Modal>
);
