'use client';
import { api } from '@/lib/api';
import { Profile, setMe } from '@/lib/me';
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
      <div className="grid gap-6 items-start lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section className="card !p-6 grid gap-5 justify-items-center text-center">
          <Avatar name={me.name} url={me.avatarUrl} className="!size-32 !text-5xl font-display" />
          <div className="min-w-0 max-w-full grid gap-1 justify-items-center">
            <h2 className="!text-xl break-words">{me.name}</h2>
            <p className="text-muted break-all">{me.email}</p>
            <span className="pill mt-1">{roles[me.role]}</span>
          </div>
          <div className="grid justify-items-center border-t border-border pt-5 w-full">
            <ImageInput
              path="me/avatar"
              max={512}
              label={me.avatarUrl ? 'Trocar foto' : 'Colocar foto'}
              has={!!me.avatarUrl}
              onDone={setMe}
            />
          </div>
        </section>
        <Panel title="Seus dados">
          <div className="panel-body">
            <Form
              key={`${me.name}|${me.bio}`}
              compact
              submit="Salvar perfil"
              done="Perfil salvo."
              onSubmit={async d => setMe(await api('me', 'PATCH', Object.fromEntries(d)))}
            >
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
                <input
                  value={me.email ?? ''}
                  readOnly
                  className="field !bg-card2 !border-border text-muted"
                />
              </label>
              <label>
                Sobre você (opcional)
                <textarea
                  name="bio"
                  maxLength={300}
                  defaultValue={me.bio ?? ''}
                  className="field"
                />
              </label>
            </Form>
          </div>
        </Panel>
      </div>
    </>
  );
}
