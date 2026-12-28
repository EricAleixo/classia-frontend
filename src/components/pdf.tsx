'use client';
import { Button } from './motion';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

export default function Pdf({ url }: { url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setDoc(undefined);
    setPage(1);
    setError('');
    import('pdfjs-dist')
      .then(async pdf => {
        pdf.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();
        const d = await pdf.getDocument(url).promise;
        if (alive) setDoc(d);
      })
      .catch(() => alive && setError('Não foi possível abrir o PDF.'));
    return () => {
      alive = false;
    };
  }, [url]);
  useEffect(() => {
    let task: { cancel(): void; promise: Promise<unknown> } | undefined,
      alive = true;
    doc?.getPage(page).then(p => {
      const c = canvas.current;
      if (!alive || !c) return;
      const viewport = p.getViewport({ scale: 1.8 });
      c.width = viewport.width;
      c.height = viewport.height;
      task = p.render({ canvasContext: c.getContext('2d')!, viewport });
      task.promise.catch(() => {});
    });
    return () => {
      alive = false;
      task?.cancel();
    };
  }, [doc, page]);
  return (
    <div className="grid gap-2">
      <div className="flex gap-2 items-center justify-center">
        <Button
          className="icon-btn"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <span className="text-sm tabular-nums">
          Página {page} de {doc?.numPages ?? '…'}
        </span>
        <Button
          className="icon-btn"
          aria-label="Próxima página"
          disabled={!doc || page >= doc.numPages}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
      {error ? (
        <p role="alert" className="note bad">
          {error}
        </p>
      ) : (
        <>
          {!doc && <div className="skeleton aspect-[3/4]" />}
          <canvas
            ref={canvas}
            className={
              doc ? 'w-full max-w-4xl mx-auto rounded-lg border border-border bg-white' : 'hidden'
            }
          />
        </>
      )}
    </div>
  );
}
