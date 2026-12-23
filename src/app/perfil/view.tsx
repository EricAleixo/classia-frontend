'use client';
import { api } from '@/lib/api';
import { Profile, setMe } from '@/lib/me';
import { Arcs } from '@/components/cards';
import ImageInput from '@/components/image-input';
import { Avatar } from '@/components/motion';
import { Form, PageHeader, Panel, Shell, roles } from '@/components/ui';

export default function Page() {
  return <Shell>{me => <ProfilePage me={me} />}</Shell>;
}

function ProfilePage({ me }: { me: Profile }) {
  return (
    <>
      <PageHeader title="Meu perfil" subtitle="Como você aparece para a turma." />
      <div className="panel overflow-hidden">
        <div className="art tone-0 h-32">
          <Arcs />
        </div>
        <div className="panel-body !pt-0 flex flex-wrap items-end gap-4">
          <Avatar
            name={me.name}
            url={me.avatarUrl}
            className="!size-28 !text-4xl -mt-14 ring-4 ring-card relative"
          />
          <div className="min-w-0 mr-auto pt-3">
            <h2 className="!text-xl break-words">{me.name}</h2>
            <p className="text-muted break-all">{me.email}</p>
            <span className="pill mt-1">{roles[me.role]}</span>
          </div>
          <ImageInput
            path="me/avatar"
            max={512}
            label={me.avatarUrl ? 'Trocar foto' : 'Colocar foto'}
            has={!!me.avatarUrl}
            onDone={setMe}
          />
        </div>
      </div>
      <Panel title="Seus dados">
        <div className="panel-body">
          <Form
            key={`${me.name}|${me.bio}`}
            submit="Salvar perfil"
            done="Perfil salvo."
            onSubmit={async d => setMe(await api('me', 'PATCH', Object.fromEntries(d)))}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label>
                Nome
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={me.name}
                  className="field"
                />
              </label>
              <label>
                E-mail
                <input value={me.email ?? ''} readOnly className="field opacity-60" />
              </label>
            </div>
            <label>
              Sobre você (opcional)
              <textarea name="bio" maxLength={300} defaultValue={me.bio ?? ''} className="field" />
            </label>
          </Form>
        </div>
      </Panel>
    </>
  );
}
