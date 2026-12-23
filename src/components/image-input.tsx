'use client';
import { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from './motion';
import { toast } from './toast';

// reduz a imagem no navegador antes de enviar (e descarta os metadados da câmera)
async function shrink(file: File, max: number) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise<Blob>((ok, fail) =>
    c.toBlob(b => (b ? ok(b) : fail(new Error())), 'image/jpeg', 0.86),
  );
}

export async function sendImage(path: string, file: File, max: number) {
  const body = new FormData();
  body.append(
    'file',
    await shrink(file, max).catch(() => {
      throw new Error('Não foi possível ler essa imagem. Use JPG ou PNG.');
    }),
    'imagem.jpg',
  );
  return api(path, 'POST', body);
}

export default function ImageInput({
  path,
  max,
  label,
  has,
  onDone,
  overlay,
}: {
  path: string;
  max: number;
  label: string;
  has: boolean;
  onDone: (result: any) => void;
  overlay?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const run = (p: Promise<unknown>, done: string) => {
    setBusy(true);
    p.then(
      r => {
        toast(done);
        onDone(r);
      },
      e => toast(e.message, false),
    ).finally(() => setBusy(false));
  };
  return (
    <div className={overlay ? 'absolute top-3 right-3 flex gap-2' : 'flex flex-wrap gap-2'}>
      <label className={`${overlay ? 'glass-btn' : 'btn ghost'} ${busy ? 'opacity-60' : ''}`}>
        <Camera size={17} />
        {busy ? 'Enviando…' : label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={e => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) run(sendImage(path, f, max), 'Imagem atualizada.');
          }}
        />
      </label>
      {has && (
        <Button
          className={overlay ? 'glass-btn' : 'btn danger'}
          aria-label="Remover imagem"
          title="Remover imagem"
          disabled={busy}
          onClick={() => run(api(path, 'DELETE'), 'Imagem removida.')}
        >
          <Trash2 size={17} />
          {!overlay && 'Remover'}
        </Button>
      )}
    </div>
  );
}
