'use client';
import { useState } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import { size } from '@/lib/format';

export const ACCEPT = '.pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.zip';

// vários arquivos de uma vez; o envio acontece depois que o formulário é salvo
export default function FilesPicker({
  files,
  onChange,
}: {
  files: File[];
  onChange: (f: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const add = (list: FileList | null) =>
    onChange([
      ...files,
      ...Array.from(list ?? []).filter(f =>
        ACCEPT.split(',').some(x => f.name.toLowerCase().endsWith(x)),
      ),
    ]);
  return (
    <div className="grid gap-2 min-w-0">
      <span className="font-semibold text-sm">Arquivos (opcional)</span>
      <label
        className="drop !py-4"
        data-over={over}
        onDragOver={e => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files);
        }}
      >
        <Paperclip size={24} className="text-primary" />
        <b>Anexar arquivos</b>
        <span className="text-xs text-muted">PDF, DOCX, PPTX, XLSX, imagem ou ZIP</span>
        <input
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          aria-label="Arquivos da atividade"
          onChange={e => {
            add(e.target.files);
            e.target.value = '';
          }}
        />
      </label>
      {files.map((f, i) => (
        <div key={`${f.name}${i}`} className="row !bg-card2">
          <FileText size={17} className="flex-none text-primary" />
          <span className="min-w-0 mr-auto truncate text-sm">{f.name}</span>
          <span className="text-xs text-muted whitespace-nowrap">{size(f.size)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Tirar ${f.name}`}
            onClick={() => onChange(files.filter((_, j) => j !== i))}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
