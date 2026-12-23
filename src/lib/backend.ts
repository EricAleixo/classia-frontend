// endereço da API visto pelo servidor do Next (SSR, middleware)
export const BACKEND =
  process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
