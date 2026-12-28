'use client';
import { useEffect, useRef, useState } from 'react';
import { Film, Trash2, UploadCloud } from 'lucide-react';
import { size } from '@/lib/format';

// escolha do vídeo com arrastar, prévia e tamanho; o envio acontece quando o formulário é salvo
export default function VideoPicker({ file, onFile }: { file?: File; onFile: (f?: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!file) return setUrl('');
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const take = (f?: File) => {
    if (f && (f.type === 'video/mp4' || f.type === 'video/webm')) onFile(f);
  };
  return (
    <div className="grid gap-2">
      {file ? (
        <div className="rounded-2xl border border-border bg-card2 overflow-hidden">
          <video src={url} controls preload="metadata" className="w-full aspect-video bg-black" />
          <div className="flex items-center gap-3 p-2 pl-3">
            <Film size={18} className="text-primary flex-none" />
            <span className="min-w-0 mr-auto">
              <b className="block truncate text-sm">{file.name}</b>
              <span className="text-xs text-muted">{size(file.size)}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Tirar vídeo"
              onClick={() => {
                onFile(undefined);
                if (input.current) input.current.value = '';
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      ) : (
        <label
          className="drop"
          data-over={over}
          onDragOver={e => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={e => {
            e.preventDefault();
            setOver(false);
            take(e.dataTransfer.files[0]);
          }}
        >
          <span className="chip tone-0 grid place-items-center size-14 rounded-2xl">
            <UploadCloud size={28} />
          </span>
          <b>Arraste o vídeo aqui</b>
          <span className="text-xs text-muted">ou clique para escolher · MP4 (H.264) ou WebM</span>
          <input
            ref={input}
            type="file"
            accept="video/mp4,video/webm"
            className="sr-only"
            aria-label="Vídeo da aula"
            onChange={e => take(e.target.files?.[0])}
          />
        </label>
      )}
    </div>
  );
}
