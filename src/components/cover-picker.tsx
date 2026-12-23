'use client';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';

// área de capa do formulário: clique ou arraste, com a prévia no formato em que vai aparecer
export default function CoverPicker({ name }: { name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [over, setOver] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const show = (f?: File) => setUrl(f && f.type.startsWith('image/') ? URL.createObjectURL(f) : '');
  return (
    <div className="grid gap-1.5">
      <span className="font-semibold text-sm">
        Capa <span className="font-normal text-muted">(opcional)</span>
      </span>
      <div className="relative">
        <label
          className="drop !p-0 aspect-[16/7] overflow-hidden content-center"
          data-over={over}
          onDragOver={e => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={e => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files;
            if (input.current && f[0]?.type.startsWith('image/')) {
              input.current.files = f;
              show(f[0]);
            }
          }}
        >
          {url ? (
            <img src={url} alt="Prévia da capa" className="size-full object-cover" />
          ) : (
            <>
              <ImagePlus size={28} className="text-primary" />
              <b>Arraste uma imagem</b>
              <span className="text-xs text-muted">ou clique para escolher · JPG ou PNG</span>
            </>
          )}
          <input
            ref={input}
            name={name}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Capa"
            onChange={e => show(e.target.files?.[0])}
          />
        </label>
        {url && (
          <button
            type="button"
            className="glass-btn absolute top-2 right-2"
            aria-label="Tirar imagem"
            onClick={() => {
              if (input.current) input.current.value = '';
              setUrl('');
            }}
          >
            <Trash2 size={17} />
          </button>
        )}
      </div>
    </div>
  );
}
