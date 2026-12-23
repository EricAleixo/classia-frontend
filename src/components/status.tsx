// situação da entrega: o prazo vencido não bloqueia o envio, só marca como atrasado
export const gradeText = (g: number) => g.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export const delivery = (
  submittedAt: string | null | undefined,
  dueAt: string | null,
  grade?: number | null,
  returned?: boolean,
) => {
  if (returned) return <span className="pill warn">Devolvida para ajustes</span>;
  if (grade !== null && grade !== undefined)
    return <span className="pill ok">Nota {gradeText(grade)}</span>;
  const late = !!dueAt && new Date(submittedAt ?? Date.now()) > new Date(dueAt);
  return submittedAt ? (
    <span className={late ? 'pill warn' : 'pill ok'}>
      {late ? 'Entregue com atraso' : 'Entregue'}
    </span>
  ) : (
    <span className={late ? 'pill live' : 'pill warn'}>{late ? 'Atrasada' : 'Pendente'}</span>
  );
};

export const status = (s: string) =>
  s === 'LIVE' ? (
    <span className="pill live">Ao vivo</span>
  ) : s === 'ENDED' ? (
    <span className="pill">Encerrada</span>
  ) : (
    <span className="pill">Agendada</span>
  );
