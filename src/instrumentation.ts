// datas geradas no servidor no horário local: a Vercel roda em UTC e não deixa definir TZ
export function register() {
  process.env.TZ = process.env.APP_TIMEZONE ?? 'America/Sao_Paulo';
}
