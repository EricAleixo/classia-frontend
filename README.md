# Classia — front

Next.js 15. A API fica no repositório `classia-backend`.

## Vercel

1. Add New → Project → importe este repositório (framework: Next.js).
2. Variável de ambiente `NEXT_PUBLIC_API_URL` = endereço HTTPS da API.
3. Deploy. Depois, coloque o endereço gerado em `CORS_ORIGIN` no servidor da API.

Mudou a variável? Faça um novo deploy: ela é gravada no build.

## Local

    npm ci && npm run dev    # espera a API em http://localhost:3001
