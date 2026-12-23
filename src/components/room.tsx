'use client';
import { Button } from './motion';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Send,
  Square,
  Users,
} from 'lucide-react';
import { tone } from '@/lib/format';
import { Avatar } from './motion';
import { session } from '@/lib/api';

// Para redes restritas, adicione aqui um servidor TURN (ex.: coturn).
const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

type Peer = {
  name: string;
  pc: RTCPeerConnection;
  audio?: MediaStreamAudioSourceNode;
  out?: MediaStreamAudioDestinationNode;
  queue: Promise<unknown>;
};

type Tile = { id: string; name: string; stream: MediaStream; state: string };

type Person = {
  id: string;
  name: string;
  avatar: string | null;
  host: boolean;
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
  note,
}: {
  person: Person;
  stream?: MediaStream;
  self?: boolean;
  note?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const video = (person.cam || person.screen) && !!stream?.getVideoTracks().length;
  useEffect(() => {
    if (!ref.current || !stream) return;
    ref.current.srcObject = stream;
    ref.current.play().catch(() => {});
  }, [stream]);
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
          muted={self}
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
        {self ? 'Você' : person.name}
        {person.host && !self && ' · Professor'}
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
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [chat, setChat] = useState<Message[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [me, setMe] = useState('');
  const [on, setOn] = useState({ mic: false, cam: false, screen: false });
  const [preview, setPreview] = useState<MediaStream>();
  const [msg, setMsg] = useState('Conectando…');
  const socket = useRef<Socket | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const media = useRef<{
    mic?: MediaStreamTrack;
    cam?: MediaStreamTrack;
    screen?: MediaStreamTrack;
  }>({});
  const ctx = useRef<AudioContext | null>(null);
  const isHost = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat]);

  // O professor envia a cada aluno a mistura de todas as vozes, menos a do próprio aluno.
  function mix() {
    const a = ctx.current!,
      mic = media.current.mic;
    const own = mic && a.createMediaStreamSource(new MediaStream([mic]));
    peers.current.forEach(p => p.audio?.disconnect());
    peers.current.forEach(target => {
      if (!target.out) return;
      own?.connect(target.out);
      peers.current.forEach(other => {
        if (other !== target) other.audio?.connect(target.out!);
      });
    });
    mixOwn.current?.disconnect();
    mixOwn.current = own;
  }
  const mixOwn = useRef<MediaStreamAudioSourceNode | undefined>(undefined);
  const sender = (pc: RTCPeerConnection, kind: string) =>
    pc.getTransceivers().find(t => t.receiver.track.kind === kind)!.sender;
  function publish() {
    const video = media.current.screen ?? media.current.cam ?? null;
    peers.current.forEach(p => {
      sender(p.pc, 'video')?.replaceTrack(video);
      if (!isHost.current) sender(p.pc, 'audio')?.replaceTrack(media.current.mic ?? null);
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
      if (isHost.current) mix();
      setMsg('');
    } catch {
      setMsg('Não foi possível acessar o dispositivo. Verifique a permissão do navegador.');
    }
  }

  useEffect(() => {
    ctx.current = new AudioContext();
    ctx.current.resume().catch(() => {});
    const s = io(
      process.env.NEXT_PUBLIC_SOCKET_URL ??
        process.env.NEXT_PUBLIC_API_URL ??
        `${location.protocol}//${location.hostname}:3001`,
      { auth: { token: session()?.accessToken }, reconnection: false },
    );
    socket.current = s;
    const update = (pid: string, patch: Partial<Tile>) =>
      setTiles(t => t.map(x => (x.id === pid ? { ...x, ...patch } : x)));
    const drop = (pid: string) => {
      const p = peers.current.get(pid);
      p?.audio?.disconnect();
      p?.pc.close();
      peers.current.delete(pid);
      setTiles(t => t.filter(x => x.id !== pid));
    };
    function create(pid: string, name: string) {
      const pc = new RTCPeerConnection(ICE),
        stream = new MediaStream();
      const peer: Peer = { name, pc, queue: Promise.resolve() };
      peers.current.set(pid, peer);
      setTiles(t => [...t, { id: pid, name, stream, state: 'new' }]);
      pc.onicecandidate = e =>
        e.candidate && s.emit('signal', { to: pid, data: { candidate: e.candidate } });
      pc.onconnectionstatechange = () => update(pid, { state: pc.connectionState });
      pc.ontrack = e => {
        stream.addTrack(e.track);
        update(pid, { stream: new MediaStream(stream.getTracks()) });
        if (isHost.current && e.track.kind === 'audio') {
          peer.audio = ctx.current!.createMediaStreamSource(new MediaStream([e.track]));
          mix();
        }
      };
      return peer;
    }
    s.on('connect', () =>
      s.emit('join', id, (r: { host?: boolean; error?: string }) => {
        if (r.error) return onLeave(r.error);
        isHost.current = !!r.host;
        setHost(!!r.host);
        setMsg('');
      }),
    );
    s.on('peer', async ({ id: pid, name }) => {
      // só o professor recebe: ele faz a oferta
      isHost.current = true;
      const p = create(pid, name);
      p.out = ctx.current!.createMediaStreamDestination();
      p.pc.addTransceiver(p.out.stream.getAudioTracks()[0], { direction: 'sendrecv' });
      p.pc.addTransceiver(media.current.screen ?? media.current.cam ?? 'video', {
        direction: 'sendrecv',
      });
      mix();
      await p.pc.setLocalDescription();
      s.emit('signal', { to: pid, data: { description: p.pc.localDescription } });
    });
    s.on('signal', ({ from, data }) => {
      const p = peers.current.get(from) ?? create(from, 'Professor');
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
            s.emit('signal', { data: { description: p.pc.localDescription } });
          }
        })
        .catch(() => setMsg('Falha ao conectar. Saia e entre novamente.'));
    });
    s.on('left', ({ id: pid }) => {
      drop(pid);
      if (isHost.current) mix();
    });
    s.on('chat', m => setChat(c => [...c.slice(-200), m]));
    s.on('roster', setPeople);
    s.on('connect', () => setMe(s.id ?? ''));
    s.on('connect_error', e => onLeave(e.message));
    s.on('disconnect', reason => {
      if (reason !== 'io client disconnect') onLeave('Você saiu da sala.');
    });
    return () => {
      s.disconnect();
      peers.current.forEach(p => p.pc.close());
      peers.current.clear();
      Object.values(media.current).forEach(t => t?.stop());
      media.current = {};
      ctx.current?.close();
      setTiles([]);
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const mine = people.find(p => p.id === me);
  // quem apresenta a tela vem primeiro, depois o professor
  const others = people
    .filter(p => p.id !== me)
    .sort((a, b) => Number(b.screen) - Number(a.screen) || Number(b.host) - Number(a.host));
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
            const tile = tiles.find(t => t.id === p.id);
            return (
              <Tile
                key={p.id}
                person={p}
                stream={tile?.stream}
                note={tile && tile.state !== 'connected' ? 'conectando' : undefined}
              />
            );
          })}
          {mine && <Tile person={{ ...mine, ...on }} stream={preview} self />}
        </div>
        <div className="flex gap-3 flex-wrap justify-center sticky bottom-20 md:bottom-4">
          {buttons.map(
            ([k, Icon, Off, label]) =>
              (k !== 'screen' || host) && (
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
              ),
          )}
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
        <section className="rounded-3xl bg-card border border-border flex flex-col h-[32rem] lg:h-[calc(100dvh-11rem)] lg:max-h-[36rem]">
          <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
            <h2>Chat</h2>
            <span className="pill" title={people.map(p => p.name).join(', ')}>
              <Users size={13} />
              {people.length} na sala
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
