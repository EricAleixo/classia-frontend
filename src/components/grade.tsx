'use client';
import { useState } from 'react';
import { MessageSquare, RotateCcw, Star } from 'lucide-react';
import { api } from '@/lib/api';
import Dialog from './dialog';
import { Button } from './motion';
import Switch from './switch';
import { Form } from './ui';

function ReviewForm({
  activityId,
  student,
  onDone,
  close,
}: {
  activityId: string;
  student: any;
  onDone: () => void;
  close: () => void;
}) {
  const s = student.submission;
  const [action, setAction] = useState('GRADE');
  const send = async (body: object) => {
    await api(`activities/${activityId}/submissions/${student.id}/review`, 'PUT', body);
    onDone();
    close();
  };
  const copy = {
    GRADE: ['Salvar nota', 'Nota salva.'],
    RETURN: ['Devolver ao aluno', 'Atividade devolvida para ajustes.'],
    COMMENT: ['Enviar comentário', 'Comentário enviado.'],
  }[action as 'GRADE'];
  return (
    <Form
      submit={copy[0]}
      done={copy[1]}
      onSubmit={async d => {
        const text = String(d.get('grade') ?? '').replace(',', '.');
        const grade = action === 'GRADE' ? Math.round(Number(text) * 10) / 10 : undefined;
        if (action === 'GRADE' && (!text || !(grade! >= 0 && grade! <= 10)))
          throw new Error('A nota vai de 0 a 10.');
        await send({ action, grade, feedback: d.get('feedback') });
      }}
    >
      <p className="note">
        Arquivo:{' '}
        <a href={s.url} target="_blank" className="link break-all">
          {s.name}
        </a>
      </p>
      <Switch
        label="O que fazer"
        value={action}
        onChange={setAction}
        options={[
          { value: 'GRADE', label: 'Nota' },
          { value: 'RETURN', label: 'Devolver', icon: RotateCcw },
          { value: 'COMMENT', label: 'Comentar', icon: MessageSquare },
        ]}
      />
      {action === 'GRADE' && (
        <label>
          Nota (0 a 10)
          <input
            name="grade"
            type="number"
            min={0}
            max={10}
            step={0.1}
            defaultValue={s.grade ?? ''}
            className="field !text-2xl"
          />
        </label>
      )}
      {action === 'RETURN' && (
        <p className="text-sm text-muted">
          O aluno vê o seu comentário e pode enviar o arquivo de novo.
          {s.grade !== null && ' A nota atual é removida.'}
        </p>
      )}
      <label>
        {action === 'RETURN'
          ? 'O que precisa ajustar'
          : action === 'COMMENT'
            ? 'Comentário'
            : 'Comentário (opcional)'}
        <textarea
          name="feedback"
          required={action !== 'GRADE'}
          maxLength={1000}
          defaultValue={s.feedback ?? ''}
          className="field"
        />
      </label>
      {s.grade !== null && action === 'GRADE' && (
        <button
          type="button"
          className="link justify-self-start self-start"
          onClick={() => send({ action: 'REOPEN' })}
        >
          Remover nota e liberar reenvio
        </button>
      )}
    </Form>
  );
}

export default function Grade({
  activityId,
  student,
  onDone,
}: {
  activityId: string;
  student: any;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        className="btn ghost"
        aria-label={`Avaliar ${student.name}`}
        onClick={() => setOpen(true)}
      >
        <MessageSquare size={16} />
        Avaliar
      </Button>
      {open && (
        <Dialog
          title="Avaliar entrega"
          hint={student.name}
          icon={Star}
          color="tone-2"
          onClose={() => setOpen(false)}
        >
          {close => (
            <ReviewForm activityId={activityId} student={student} onDone={onDone} close={close} />
          )}
        </Dialog>
      )}
    </>
  );
}
