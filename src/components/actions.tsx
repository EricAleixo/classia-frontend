'use client';
import Dialog from './dialog';
import { Button } from './motion';
import { ReactNode, useState } from 'react';
import { BookOpen, ClipboardList, KeyRound, LucideIcon, Pencil, Radio, Users } from 'lucide-react';
import CoverPicker from './cover-picker';
import { api, upload, useLoad } from '@/lib/api';
import FilesPicker from './files-picker';
import { DateTimeField } from './calendar';
import Select from './select';
import { sendImage } from './image-input';
import { toast } from './toast';
import { Form, Modal } from './ui';

export const NewClassroom = ({ onDone }: { onDone: () => void }) => (
  <Modal
    label="Nova turma"
    icon={Users}
    color="tone-0"
    hint="Depois de criar, você recebe o código e o link de convite."
  >
    <Form
      submit="Criar turma"
      done="Turma criada."
      onSubmit={async d => {
        await api('classrooms', 'POST', {
          name: d.get('name'),
          description: d.get('description'),
          ...(d.get('capacity') ? { capacity: Number(d.get('capacity')) } : {}),
        });
        onDone();
      }}
    >
      <label>
        Nome da turma
        <input name="name" required minLength={2} className="field" />
      </label>
      <label>
        Descrição (opcional)
        <input name="description" className="field" />
      </label>
      <label>
        Limite de alunos (opcional)
        <input
          name="capacity"
          type="number"
          min={1}
          max={1000}
          placeholder="Sem limite"
          className="field"
        />
      </label>
    </Form>
  </Modal>
);

export const JoinClassroom = ({ onDone }: { onDone: () => void }) => (
  <Modal
    label="Entrar em turma"
    icon={KeyRound}
    color="tone-2"
    hint="O professor precisa aprovar o seu pedido."
  >
    <Form
      submit="Pedir para entrar"
      done="Pedido enviado. Aguarde o professor aprovar."
      onSubmit={async d => {
        await api('classrooms/join', 'POST', Object.fromEntries(d));
        onDone();
      }}
    >
      <label>
        Código da turma (8 caracteres)
        <input
          name="code"
          required
          minLength={8}
          maxLength={8}
          autoComplete="off"
          spellCheck={false}
          className="field uppercase tracking-widest"
        />
      </label>
    </Form>
  </Modal>
);

// o curso nasce sem turmas; elas são ligadas depois. Criado de dentro de uma turma, já fica ligado a ela.
export const NewCourse = ({
  onDone,
  room,
}: {
  onDone: () => void;
  room?: { id: string; name: string };
}) => (
  <Modal
    label="Novo curso"
    icon={BookOpen}
    color="tone-1"
    hint={
      room
        ? `Já entra na turma ${room.name}.`
        : 'Você escolhe as turmas depois, na página do curso.'
    }
  >
    <Form
      submit="Criar curso"
      done="Curso criado."
      onSubmit={async d => {
        const course = await api('courses', 'POST', {
          title: d.get('title'),
          ...(room ? { classroomIds: [room.id] } : {}),
        });
        const cover = d.get('cover') as File;
        // o curso já existe: se só a capa falhar, avisa sem pedir para criar de novo
        if (cover?.size)
          await sendImage(`courses/${course.id}/cover`, cover, 1280).catch(e =>
            toast(`Curso criado sem a capa. ${e.message}`, false),
          );
        onDone();
      }}
    >
      <label>
        Nome do curso
        <input
          name="title"
          required
          minLength={2}
          placeholder="Ex.: Matemática do 9º ano"
          className="field"
        />
      </label>
      <CoverPicker name="cover" />
    </Form>
  </Modal>
);

const Pick = ({
  name,
  value,
  label,
  detail,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  detail?: string;
  checked?: boolean;
}) => (
  <label className="choice !flex items-center gap-3 !justify-start">
    <input
      type="checkbox"
      name={name}
      value={value}
      defaultChecked={checked}
      className="size-5 accent-solid flex-none"
    />
    <span className="min-w-0">
      <span className="block break-words">{label}</span>
      {detail && <span className="block text-xs font-normal text-muted">{detail}</span>}
    </span>
  </label>
);

const setRooms = (courseId: string, classroomIds: unknown[]) =>
  api(`courses/${courseId}/classrooms`, 'PUT', { classroomIds });

export const CourseRooms = ({
  course,
  rooms,
  onDone,
}: {
  course: any;
  rooms: any[];
  onDone: () => void;
}) => (
  <Modal
    label="Turmas do curso"
    icon={Users}
    color="tone-2"
    trigger="Turmas"
    ghost
    hint={`Quem estiver nas turmas marcadas acessa “${course.title}”.`}
  >
    <Form
      submit="Salvar"
      done="Turmas atualizadas."
      onSubmit={async d => {
        await setRooms(course.id, d.getAll('rooms'));
        onDone();
      }}
    >
      <div className="grid gap-2">
        {rooms.map(r => (
          <Pick
            key={r.id}
            name="rooms"
            value={r.id}
            label={r.name}
            detail={`${r._count.members} aluno(s)`}
            checked={course.classrooms.some((c: any) => c.id === r.id)}
          />
        ))}
        {rooms.length === 0 && <p className="note">Você ainda não tem turmas.</p>}
      </div>
    </Form>
  </Modal>
);

export const AddCourses = ({
  room,
  courses,
  onDone,
}: {
  room: { id: string; name: string };
  courses: any[];
  onDone: () => void;
}) => (
  <Modal
    label="Adicionar curso"
    icon={BookOpen}
    color="tone-1"
    ghost
    hint={`Escolha cursos que já existem para a turma ${room.name}.`}
  >
    <Form
      submit="Adicionar"
      done="Cursos adicionados à turma."
      onSubmit={async d => {
        const chosen = courses.filter(c => d.getAll('courses').includes(c.id));
        if (!chosen.length) throw new Error('Marque pelo menos um curso.');
        await Promise.all(
          chosen.map(c => setRooms(c.id, [...c.classrooms.map((r: any) => r.id), room.id])),
        );
        onDone();
      }}
    >
      <div className="grid gap-2">
        {courses.map(c => (
          <Pick key={c.id} name="courses" value={c.id} label={c.title} />
        ))}
      </div>
    </Form>
  </Modal>
);

// botão que abre um formulário de edição já preenchido
function EditButton({
  label,
  hint,
  icon,
  color,
  children,
}: {
  label: string;
  hint: string;
  icon: LucideIcon;
  color: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="btn ghost" onClick={() => setOpen(true)}>
        <Pencil size={16} />
        {label}
      </Button>
      {open && (
        <Dialog title={label} hint={hint} icon={icon} color={color} onClose={() => setOpen(false)}>
          {() => children}
        </Dialog>
      )}
    </>
  );
}

export const EditClassroom = ({ room, onDone }: { room: any; onDone: () => void }) => (
  <EditButton label="Editar turma" hint={room.name} icon={Users} color="tone-0">
    <Form
      submit="Salvar"
      done="Turma atualizada."
      onSubmit={async d => {
        await api(`classrooms/${room.id}`, 'PATCH', {
          name: d.get('name'),
          description: d.get('description'),
        });
        onDone();
      }}
    >
      <label>
        Nome da turma
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          defaultValue={room.name}
          className="field"
        />
      </label>
      <label>
        Descrição (opcional)
        <input
          name="description"
          maxLength={500}
          defaultValue={room.description ?? ''}
          className="field"
        />
      </label>
    </Form>
  </EditButton>
);

export const EditActivity = ({ activity, onDone }: { activity: any; onDone: () => void }) => (
  <EditButton label="Editar atividade" hint={activity.title} icon={ClipboardList} color="tone-3">
    <Form
      submit="Salvar"
      done="Atividade atualizada."
      onSubmit={async d => {
        await api(`activities/${activity.id}`, 'PATCH', {
          title: d.get('title'),
          description: d.get('description'),
          ...(d.get('dueAt') ? { dueAt: new Date(String(d.get('dueAt'))).toISOString() } : {}),
        });
        onDone();
      }}
    >
      <label>
        Título
        <input
          name="title"
          required
          minLength={2}
          maxLength={120}
          defaultValue={activity.title}
          className="field"
        />
      </label>
      <label>
        Instruções (opcional)
        <textarea
          name="description"
          maxLength={2000}
          defaultValue={activity.description ?? ''}
          className="field"
        />
      </label>
      <DateTimeField name="dueAt" label="Prazo (opcional)" defaultValue={activity.dueAt} />
    </Form>
  </EditButton>
);

export const EditCourse = ({ course, onDone }: { course: any; onDone: () => void }) => (
  <EditButton label="Editar curso" hint={course.title} icon={BookOpen} color="tone-1">
    <Form
      submit="Salvar"
      done="Curso atualizado."
      onSubmit={async d => {
        await api(`courses/${course.id}`, 'PATCH', { title: d.get('title') });
        onDone();
      }}
    >
      <label>
        Nome do curso
        <input
          name="title"
          required
          minLength={2}
          maxLength={120}
          defaultValue={course.title}
          className="field"
        />
      </label>
    </Form>
  </EditButton>
);

type Named = { id: string; name?: string; title?: string };

export const NewActivity = ({
  rooms,
  courses,
  onDone,
}: {
  rooms: Named[];
  courses: Named[];
  onDone: () => void;
}) => (
  <Modal
    label="Nova atividade"
    icon={ClipboardList}
    color="tone-3"
    hint="Anexe o enunciado; os alunos entregam por aqui."
  >
    <ActivityForm rooms={rooms} courses={courses} onDone={onDone} />
  </Modal>
);

function ActivityForm({
  rooms,
  courses,
  onDone,
}: {
  rooms: Named[];
  courses: Named[];
  onDone: () => void;
}) {
  const [kind, setKind] = useState(rooms.length ? 'classroomId' : 'courseId');
  const list = kind === 'courseId' ? courses : rooms;
  const [files, setFiles] = useState<File[]>([]);
  return (
    <Form
      submit="Criar atividade"
      done="Atividade criada."
      onSubmit={async d => {
        const activity = await api('activities', 'POST', {
          [kind]: d.get('target'),
          title: d.get('title'),
          description: d.get('description'),
          ...(d.get('dueAt') ? { dueAt: new Date(String(d.get('dueAt'))).toISOString() } : {}),
        });
        // a atividade já existe: um anexo que falhe é avisado, sem pedir para criar de novo
        for (const f of files)
          await upload(`activities/${activity.id}/files`, f, () => {}).catch(() =>
            toast(`Não foi possível anexar ${f.name}.`, false),
          );
        onDone();
      }}
    >
      {!!rooms.length && !!courses.length && (
        <fieldset>
          <legend className="font-semibold text-sm mb-1">Para quem?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['classroomId', 'Uma turma', 'Extensão, reposição', Users],
                ['courseId', 'Um curso', 'Todos que fazem', BookOpen],
              ] as const
            ).map(([v, label, hint, Icon]) => (
              <label key={v} className="choice text-center">
                <input
                  type="radio"
                  name="kind"
                  className="sr-only"
                  checked={kind === v}
                  onChange={() => setKind(v)}
                />
                <Icon />
                {label}
                <span className="text-xs font-normal text-muted">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-1.5">
        <span className="font-semibold text-sm">{kind === 'courseId' ? 'Curso' : 'Turma'}</span>
        <Select
          key={kind}
          name="target"
          label={kind === 'courseId' ? 'Curso' : 'Turma'}
          options={list.map(r => ({ value: r.id, label: r.name ?? r.title! }))}
        />
      </div>
      <label>
        Título
        <input name="title" required minLength={2} className="field" />
      </label>
      <label>
        Instruções (opcional)
        <textarea name="description" className="field" />
      </label>
      <FilesPicker files={files} onChange={setFiles} />
      <DateTimeField name="dueAt" label="Prazo (opcional)" />
    </Form>
  );
}

function ScheduleForm({
  rooms,
  onDone,
  day,
  session,
}: {
  rooms: any[];
  onDone: () => void;
  day?: string;
  session?: any;
}) {
  const courses = useLoad<any[]>('courses');
  const [courseId, setCourseId] = useState<string>(session?.courseId ?? '');
  const course = courses.data?.find(c => c.id === courseId);
  // com curso escolhido, só entram as turmas que fazem esse curso
  const allowed = course
    ? rooms.filter(r => course.classrooms.some((c: any) => c.id === r.id))
    : rooms;
  return (
    <Form
      submit={session ? 'Salvar' : 'Agendar'}
      done={session ? 'Aula atualizada.' : 'Aula agendada.'}
      onSubmit={async d => {
        const classroomIds = d.getAll('rooms');
        if (!classroomIds.length) throw new Error('Marque ao menos uma turma.');
        if (!d.get('startsAt')) throw new Error('Escolha a data e o horário.');
        await api(session ? `live/${session.id}` : 'live', session ? 'PATCH' : 'POST', {
          classroomIds,
          ...(courseId ? { courseId } : {}),
          title: d.get('title'),
          description: d.get('description'),
          startsAt: new Date(String(d.get('startsAt'))).toISOString(),
        });
        onDone();
      }}
    >
      <div className="grid gap-1.5">
        <span className="font-semibold text-sm">Curso (opcional)</span>
        <Select
          label="Curso"
          value={courseId}
          onChange={setCourseId}
          options={[
            { value: '', label: 'Nenhum curso' },
            ...(courses.data ?? []).map(c => ({ value: c.id, label: c.title })),
          ]}
        />
      </div>
      <fieldset key={courseId} className="grid gap-2">
        <legend className="font-semibold text-sm mb-1.5">Turmas</legend>
        {allowed.map(r => (
          <Pick
            key={r.id}
            name="rooms"
            value={r.id}
            label={r.name}
            detail={`${r._count.members} aluno(s)`}
            checked={session ? session.roomIds.includes(r.id) : allowed.length === 1}
          />
        ))}
        {allowed.length === 0 && (
          <p className="note">
            Nenhuma turma tem este curso. Ligue o curso a uma turma na página do curso.
          </p>
        )}
      </fieldset>
      <label>
        Título
        <input
          name="title"
          required
          minLength={2}
          defaultValue={session?.title}
          className="field"
        />
      </label>
      <label>
        Descrição (opcional)
        <textarea name="description" defaultValue={session?.description ?? ''} className="field" />
      </label>
      <DateTimeField
        name="startsAt"
        label="Data e horário"
        defaultDay={day}
        defaultValue={session?.startsAt}
      />
    </Form>
  );
}

export const ScheduleLive = ({
  ghost,
  ...props
}: {
  rooms: any[];
  onDone: () => void;
  day?: string;
  ghost?: boolean;
}) => (
  <Modal
    label="Agendar aula"
    ghost={ghost}
    icon={Radio}
    color="tone-4"
    hint="Uma turma ou várias; escolha um curso para juntar quem faz o mesmo."
  >
    <ScheduleForm {...props} />
  </Modal>
);

export function EditLive(props: { session: any; rooms: any[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="btn ghost" onClick={() => setOpen(true)}>
        <Pencil size={16} />
        Editar aula
      </Button>
      {open && (
        <Dialog
          title="Editar aula"
          hint={props.session.title}
          icon={Radio}
          color="tone-4"
          onClose={() => setOpen(false)}
        >
          {() => <ScheduleForm {...props} />}
        </Dialog>
      )}
    </>
  );
}
