'use client';
import { ask } from './confirm';
import { useEffect, useRef, useState } from 'react';
import { Circle, Download, Square } from 'lucide-react';
import { upload } from '@/lib/api';
import { Button } from './motion';
import { toast } from './toast';

// grava no navegador e, ao parar, salva sozinho no sistema
export default function Recorder({
  title,
  liveId,
  ended,
  onSaved,
}: {
  title: string;
  liveId: string;
  ended: boolean;
  onSaved: () => void;
}) {
  const rec = useRef<MediaRecorder | null>(null);
  const [on, setOn] = useState(false);
  const [file, setFile] = useState<File>(); // só fica aqui enquanto não foi salvo
  const [url, setUrl] = useState('');
  const [pct, setPct] = useState<number>();
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!on && !file) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [on, file]);
  const stop = () => {
    if (rec.current?.state === 'recording') rec.current.stop();
  };
  useEffect(() => () => stop(), []);
  useEffect(() => {
    if (ended) stop();
  }, [ended]);
  async function save(f: File) {
    setMsg('');
    setPct(0);
    try {
      await upload('recordings', f, setPct, { title: `Gravação: ${title}`.slice(0, 120), liveId });
      setFile(undefined);
      toast('Gravação salva no sistema.');
      onSaved();
    } catch (e) {
      setMsg(`${(e as Error).message} Baixe o arquivo ou tente salvar de novo.`);
    }
    setPct(undefined);
  }
  async function start() {
    if (
      !(await ask({
        title: 'Gravar aula',
        text: 'Avise a turma de que a aula será gravada. Em seguida, escolha ESTA guia e marque o compartilhamento de áudio.',
        action: 'Começar',
      }))
    )
      return;
    const streams: MediaStream[] = [];
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
        preferCurrentTab: true,
      } as DisplayMediaStreamOptions);
      streams.push(screen);
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      streams.push(mic);
      const audio = new AudioContext(),
        out = audio.createMediaStreamDestination();
      streams
        .filter(s => s.getAudioTracks().length)
        .forEach(s => audio.createMediaStreamSource(s).connect(out));
      const r = new MediaRecorder(
        new MediaStream([...screen.getVideoTracks(), ...out.stream.getAudioTracks()]),
        { mimeType: 'video/webm' },
      );
      const chunks: Blob[] = [];
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => {
        streams.forEach(s => s.getTracks().forEach(t => t.stop()));
        audio.close();
        const f = new File(chunks, 'gravacao.webm', { type: 'video/webm' });
        setFile(f);
        setUrl(URL.createObjectURL(f));
        setOn(false);
        save(f);
      };
      screen.getVideoTracks()[0].onended = stop;
      r.start(1000);
      rec.current = r;
      setOn(true);
      setMsg('');
      setFile(undefined);
    } catch {
      streams.forEach(s => s.getTracks().forEach(t => t.stop()));
      setMsg('Não foi possível gravar. Use Chrome ou Edge no computador e permita o acesso.');
    }
  }
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>Gravações desta aula</h2>
          {!ended && (
            <p className="text-sm text-muted">
              Salva sozinha ao parar. Use Chrome ou Edge no computador.
            </p>
          )}
        </div>
        {(!ended || on) && (
          <Button
            className={on ? 'btn danger' : 'btn'}
            disabled={pct !== undefined}
            onClick={() => (on ? stop() : start())}
          >
            {on ? (
              <>
                <Square size={16} />
                Parar e salvar
              </>
            ) : (
              <>
                <Circle size={16} fill="currentColor" />
                Gravar aula
              </>
            )}
          </Button>
        )}
      </div>
      {on && <p className="note bad">Gravando. Não feche esta página.</p>}
      {pct !== undefined && (
        <div role="status">
          <progress aria-label="Salvando gravação" className="bar" max={100} value={pct} />
          <p className="text-sm text-muted">{pct < 100 ? `Salvando ${pct}%` : 'Processando…'}</p>
        </div>
      )}
      {msg && (
        <p role="alert" className="note bad">
          {msg}
        </p>
      )}
      {file && pct === undefined && (
        <div className="flex flex-wrap gap-2">
          <Button className="btn" onClick={() => save(file)}>
            Tentar salvar de novo
          </Button>
          <a className="btn ghost" href={url} download="gravacao.webm">
            <Download size={16} />
            Baixar
          </a>
        </div>
      )}
    </div>
  );
}
