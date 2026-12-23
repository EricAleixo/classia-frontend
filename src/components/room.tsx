'use client';
import { Button } from './motion';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Camera,
  CameraOff,
  Hand,
  Mic,
  MicOff,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Send,
  Square,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { tone } from '@/lib/format';
import { Avatar } from './motion';
import { session } from '@/lib/api';

// Para redes restritas, adicione aqui um servidor TURN (ex.: coturn).
const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

type Peer = { pc: RTCPeerConnection; queue: Promise<unknown> };

type Link = { id: string; stream: MediaStream; state: string };

type Person = {
  id: string;
  userId: string;
  name: string;
  avatar: string | null;
  host: boolean;
  canSend: boolean;
  asking: boolean;
  mic: boolean;
  cam: boolean;
  screen: boolean;
};
type Message = { from: string; name: string; avatar: string | null; text: string; at: number };

// cada pessoa tem sempre um quadro: com o vídeo ligado, ou com a foto sobre um fundo colorido
function Tile({
  person,
  stream,
  self,
  own,
  muted,
  note,
}: {
  person: Person;
  stream?: MediaStream;
  self?: boolean;
  own?: boolean; // outro aparelho da mesma conta
  muted?: boolean;
  note?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const video = (person.cam || person.screen) && !!stream?.getVideoTracks().length;
  useEffect(() => {
    if (!ref.current || !stream) return;
    ref.current.srcObject = stream;
    ref.current.play().catch(() => {});
  }, [stream, muted]);
  return (
    <figure
      className={`art ${tone(person.name)} relative aspect-video rounded-2xl overflow-hidden grid place-items-center ${person.screen ? 'col-span-full' : ''}`}
    >
      {/* o vídeo continua montado mesmo sem imagem: é por ele que sai o áudio */}
      {stream && (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={self || own || muted}
          className={`absolute inset-0 size-full object-contain bg-black ${video ? '' : 'opacity-0'}`}
        />
      )}
      {!video && (
        <Avatar
          name={person.name}
          url={person.avatar}
          className="relative !size-20 md:!size-24 !text-3xl border-4 border-white/25"
        />
      )}
      <figcaption className="absolute left-2 bottom-2 max-w-[calc(100%-3.5rem)] truncate rounded-lg bg-black/55 px-2.5 py-1 text-xs font-semibold text-white">
        {self ? 'Você' : own ? 'Você (outro aparelho)' : person.name}
        {person.host && !self && !own && ' · Professor'}
        {note && ` · ${note}`}
      </figcaption>
      <span
        className={`absolute right-2 bottom-2 grid place-items-center size-7 rounded-full text-white ${person.mic ? 'bg-black/55' : 'bg-[#C43D5C]'}`}
        title={person.mic ? 'Microfone ligado' : 'Microfone desligado'}
      >
        {person.mic ? <Mic size={14} /> : <MicOff size={14} />}
      </span>
    </figure>
  );
}

export default function Room({
  id,
  onLeave,
  onEnd,
}: {
  id: string;
  onLeave: (msg?: string) => void;
  onEnd?: () => void; // só o professor encerra
}) {
  const [host, setHost] = useState(false);
  const [links, setLinks] = useState<Link[]>([]);
  const [chat, setChat] = useState<Message[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [me, setMe] = useState('');
  const [on, setOn] = useState({ mic: false, cam: false, screen: false });
  const [preview, setPreview] = useState<MediaStream>();
  const [sound, setSound] = useState(true);
  const [msg, setMsg] = useState('Conectando…');
  const socket = useRef<Socket | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const media = useRef<{
    mic?: MediaStreamTrack;
    cam?: MediaStreamTrack;
    screen?: MediaStreamTrack;
  }>({});
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat]);

  const sender = (pc: RTCPeerConnection, kind: string) =>
    pc.getTransceivers().find(t => t.receiver.track.kind === kind)?.sender;
  // cada um envia direto para todos os outros o que estiver ligado
  function publish() {
    const video = media.current.screen ?? media.current.cam ?? null;
    peers.current.forEach(p => {
      sender(p.pc, 'audio')?.replaceTrack(media.current.mic ?? null);
      sender(p.pc, 'video')?.replaceTrack(video);
    });
    setPreview(video ? new MediaStream([video]) : undefined);
    const state = {
      mic: !!media.current.mic,
      cam: !!media.current.cam,
      screen: !!media.current.screen,
    };
    setOn(state);
    socket.current?.emit('media', state);
  }
  function stopAll() {
    Object.values(media.current).forEach(t => t?.stop());
    media.current = {};
  }
  async function toggle(kind: 'mic' | 'cam' | 'screen') {
    const m = media.current;
    try {
      if (m[kind]) {
        m[kind]!.stop();
        delete m[kind];
      } else {
        const s =
          kind === 'screen'
            ? await navigator.mediaDevices.getDisplayMedia({ video: true })
            : await navigator.mediaDevices.getUserMedia(
                kind === 'mic'
                  ? { audio: { echoCancellation: true } }
                  : { video: { width: 640, height: 360 } },
              );
        m[kind] = s.getTracks()[0];
        m[kind]!.onended = () => {
          delete m[kind];
          publish();
        };
      }
      publish();
      setMsg('');
    } catch {
      setMsg('Não foi possível acessar o dispositivo. Verifique a permissão do navegador.');
    }
  }

  useEffect(() => {
    const s = io(
      process.env.NEXT_PUBLIC_SOCKET_URL ??
        process.env.NEXT_PUBLIC_API_URL ??
        `${location.protocol}//${location.hostname}:3001`,
      { auth: { token: session()?.accessToken }, reconnection: false },
    );
    socket.current = s;
    const update = (pid: string, patch: Partial<Link>) =>
      setLinks(t => t.map(x => (x.id === pid ? { ...x, ...patch } : x)));
    const drop = (pid: string) => {
      peers.current.get(pid)?.pc.close();
      peers.current.delete(pid);
      setLinks(t => t.filter(x => x.id !== pid));
    };
    function create(pid: string) {
      const pc = new RTCPeerConnection(ICE),
        stream = new MediaStream();
      const peer: Peer = { pc, queue: Promise.resolve() };
      peers.current.set(pid, peer);
      setLinks(t => [...t, { id: pid, stream, state: 'new' }]);
      pc.onicecandidate = e =>
        e.candidate && s.emit('signal', { to: pid, data: { candidate: e.candidate } });
      pc.onconnectionstatechange = () => update(pid, { state: pc.connectionState });
      pc.ontrack = e => {
        stream.addTrack(e.track);
        update(pid, { stream: new MediaStream(stream.getTracks()) });
      };
      return peer;
    }
    s.on('connect', () => {
      setMe(s.id ?? '');
      s.emit('join', id, (r: { host?: boolean; second?: boolean; error?: string }) => {
        if (r.error) return onLeave(r.error);
        setHost(!!r.host);
        // o segundo aparelho começa mudo: os dois juntos tocando fariam eco
        setSound(!r.second);
        setMsg(
          r.second
            ? 'Você já está na sala em outro aparelho. O som deste começa desligado para evitar eco.'
            : '',
        );
      });
    });
    // alguém chegou: quem já estava na sala faz a oferta
    s.on('peer', async ({ id: pid }) => {
      const p = create(pid);
      const { mic, cam, screen } = media.current;
      p.pc.addTransceiver(mic ?? 'audio', { direction: 'sendrecv' });
      p.pc.addTransceiver(screen ?? cam ?? 'video', { direction: 'sendrecv' });
      await p.pc.setLocalDescription();
      s.emit('signal', { to: pid, data: { description: p.pc.localDescription } });
    });
    s.on('signal', ({ from, data }) => {
      const p = peers.current.get(from) ?? create(from);
      p.queue = p.queue
        .then(async () => {
          if (data.candidate) return p.pc.addIceCandidate(data.candidate);
          await p.pc.setRemoteDescription(data.description);
          if (data.description.type === 'offer') {
            p.pc.getTransceivers().forEach(t => {
              t.direction = 'sendrecv';
            });
            publish();
            await p.pc.setLocalDescription();
            s.emit('signal', { to: from, data: { description: p.pc.localDescription } });
          }
        })
        .catch(() => setMsg('Falha ao conectar. Saia e entre novamente.'));
    });
    s.on('left', ({ id: pid }) => drop(pid));
    s.on('chat', m => setChat(c => [...c.slice(-200), m]));
    s.on('roster', setPeople);
    s.on('connect_error', e => onLeave(e.message));
    s.on('disconnect', reason => {
      if (reason !== 'io client disconnect') onLeave('Você saiu da sala.');
    });
    return () => {
      s.disconnect();
      peers.current.forEach(p => p.pc.close());
      peers.current.clear();
      stopAll();
      setLinks([]);
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = people.find(p => p.id === me);
  // o professor retirou a permissão: desliga tudo o que estava sendo enviado
  useEffect(() => {
    if (mine && !mine.canSend && Object.keys(media.current).length) {
      stopAll();
      publish();
    }
  }, [mine?.canSend]); // eslint-disable-line react-hooks/exhaustive-deps

  function say(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('text') as HTMLInputElement;
    socket.current?.emit('chat', input.value);
    input.value = '';
  }
  const buttons = [
    ['mic', Mic, MicOff, 'Microfone'],
    ['cam', Camera, CameraOff, 'Câmera'],
    ['screen', MonitorUp, MonitorX, 'Tela'],
  ] as const;
  // quem apresenta a tela vem primeiro, depois o professor
  const others = people
    .filter(p => p.id !== me)
    .sort((a, b) => Number(b.screen) - Number(a.screen) || Number(b.host) - Number(a.host));
  // uma linha por aluno, mesmo que esteja em dois aparelhos
  const students = [...new Map(people.filter(p => !p.host).map(p => [p.userId, p])).values()].sort(
    (a, b) => Number(b.asking) - Number(a.asking) || a.name.localeCompare(b.name),
  );
  const count = new Set(people.map(p => p.userId)).size;
  const allow = (userId: string, value: boolean) =>
    socket.current?.emit('allow', { userId, allow: value });
  const columns =
    people.length < 2
      ? ''
      : people.length <= 4
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="next-head rounded-3xl border border-border p-3 md:p-4 flex flex-col gap-3 min-h-[28rem]">
        <p role="status" className={msg ? 'note' : 'sr-only'}>
          {msg}
        </p>
        <div className={`grid gap-3 flex-1 content-center ${columns}`}>
          {others.map(p => {
            const link = links.find(t => t.id === p.id);
            return (
              <Tile
                key={p.id}
                person={p}
                own={p.userId === mine?.userId}
                muted={!sound}
                // só toca e mostra o que vem de quem pode transmitir
                stream={p.canSend ? link?.stream : undefined}
                note={p.canSend && link && link.state !== 'connected' ? 'conectando' : undefined}
              />
            );
          })}
          {mine && <Tile person={{ ...mine, ...on }} stream={preview} self />}
        </div>
        <div className="flex gap-3 flex-wrap justify-center sticky bottom-20 md:bottom-4">
          {mine?.canSend &&
            buttons.map(([k, Icon, Off, label]) => (
              <Button
                key={k}
                aria-pressed={on[k]}
                aria-label={`${label} ${on[k] ? 'ligado' : 'desligado'}`}
                title={`${on[k] ? 'Desligar' : 'Ligar'} ${label.toLowerCase()}`}
                className={`grid place-items-center size-12 rounded-full cursor-pointer text-white ${on[k] ? 'bg-[#7652C8]' : 'bg-white/15 hover:bg-white/25'}`}
                onClick={() => toggle(k)}
              >
                {on[k] || k === 'screen' ? <Icon size={20} /> : <Off size={20} />}
              </Button>
            ))}
          {mine && !mine.canSend && (
            <Button
              className={mine.asking ? 'btn ghost' : 'btn'}
              onClick={() => socket.current?.emit('ask', !mine.asking)}
            >
              <Hand size={18} />
              {mine.asking ? 'Cancelar pedido' : 'Pedir para transmitir'}
            </Button>
          )}
          <Button
            aria-pressed={sound}
            aria-label={`Som ${sound ? 'ligado' : 'desligado'}`}
            title={`${sound ? 'Desligar' : 'Ligar'} o som deste aparelho`}
            className="grid place-items-center size-12 rounded-full cursor-pointer text-white bg-white/15 hover:bg-white/25"
            onClick={() => setSound(!sound)}
          >
            {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </Button>
          <Button
            aria-label="Sair da sala"
            title="Sair da sala"
            className="grid place-items-center h-12 w-16 rounded-full cursor-pointer bg-[#C43D5C] text-white"
            onClick={() => onLeave()}
          >
            <PhoneOff size={20} />
          </Button>
        </div>
      </div>

      <aside className="grid gap-3 content-start">
        {onEnd && (
          <Button className="btn danger" onClick={onEnd}>
            <Square size={16} />
            Encerrar aula
          </Button>
        )}
        {host && students.length > 0 && (
          <section className="rounded-3xl bg-card border border-border p-4 grid gap-3">
            <h2>Quem pode transmitir</h2>
            <ul className="grid gap-2 max-h-52 overflow-y-auto">
              {students.map(p => (
                <li key={p.userId} className="flex flex-wrap items-center gap-2">
                  <Avatar name={p.name} url={p.avatar} className="!size-8 !text-xs" />
                  <span className="mr-auto min-w-0 break-words text-sm">
                    {p.name}
                    {p.asking && <span className="block text-xs text-muted">pediu para falar</span>}
                  </span>
                  {p.canSend ? (
                    <Button className="btn danger" onClick={() => allow(p.userId, false)}>
                      Retirar
                    </Button>
                  ) : (
                    <>
                      <Button className="btn" onClick={() => allow(p.userId, true)}>
                        Permitir
                      </Button>
                      {p.asking && (
                        <Button className="btn ghost" onClick={() => allow(p.userId, false)}>
                          Recusar
                        </Button>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="rounded-3xl bg-card border border-border flex flex-col h-[32rem] lg:h-[calc(100dvh-11rem)] lg:max-h-[36rem]">
          <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
            <h2>Chat</h2>
            <span className="pill" title={people.map(p => p.name).join(', ')}>
              <Users size={13} />
              {count} na sala
            </span>
          </header>
          <div
            ref={log}
            className="flex-1 overflow-y-auto p-4 flex flex-col gap-3"
            aria-live="polite"
          >
            {chat.length === 0 && (
              <p className="m-auto text-center text-sm text-muted">
                Nenhuma mensagem ainda.
                <br />
                Diga olá para a turma.
              </p>
            )}
            {chat.map((m, i) => {
              const own = m.from === me;
              const first = chat[i - 1]?.from !== m.from; // agrupa mensagens seguidas
              return (
                <div
                  key={i}
                  className={`flex gap-2 ${own ? 'flex-row-reverse' : ''} ${first ? '' : '-mt-2'}`}
                >
                  {!own && (
                    <span className="w-8 flex-none">
                      {first && (
                        <Avatar name={m.name} url={m.avatar} className="!size-8 !text-xs" />
                      )}
                    </span>
                  )}
                  <div
                    className={`grid gap-1 max-w-[82%] ${own ? 'justify-items-end' : 'justify-items-start'}`}
                  >
                    {first && (
                      <span className="text-xs text-muted">
                        {own ? 'Você' : m.name} ·{' '}
                        {new Date(m.at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                    <p
                      className={`rounded-2xl px-3 py-2 text-sm break-words [overflow-wrap:anywhere] ${own ? 'bg-[#7652C8] text-white rounded-tr-md' : 'bg-secondary rounded-tl-md'}`}
                    >
                      {m.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={say} className="flex gap-2 p-3 border-t border-border">
            <input
              name="text"
              aria-label="Mensagem"
              placeholder="Escreva uma mensagem"
              autoComplete="off"
              required
              maxLength={500}
              className="field min-w-0 !rounded-full"
            />
            <Button
              type="submit"
              className="grid place-items-center size-11 flex-none rounded-full cursor-pointer bg-[#7652C8] text-white"
              aria-label="Enviar"
            >
              <Send size={18} />
            </Button>
          </form>
        </section>
      </aside>
    </div>
  );
}
