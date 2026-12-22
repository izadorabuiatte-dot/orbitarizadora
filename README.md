# Órbita

Planner astrológico com mapa natal, trânsitos, calendário, notificações e chat
com astrólogo. O app usa Firebase Auth/Firestore para contas e sincronização,
Supabase Edge Functions para o chat e o Swiss Ephemeris para cálculos.

## Desenvolvimento

Requer Node.js 22.12 ou superior.

```sh
npm ci
npm run dev
```

O servidor local abre em `http://localhost:3000`. O chat exige login Firebase
e uma Edge Function Supabase configurada; o servidor Express não expõe um
endpoint alternativo de IA.

## Build e execução local

```sh
npm run build
npm start
```

## Deploy na Vercel

O `vercel.json` configura o build (`npm run build`), a pasta `dist` e o fallback
de rotas do React Router. Nas configurações do projeto Vercel, defina
`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` para Production e Preview.
O Firebase client config está em `firebase-applet-config.json`; adicione o
domínio de produção à lista de domínios autorizados do Firebase Authentication.

Antes de publicar o chat, configure na Supabase Edge Function `astrologer-chat`
os secrets `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `SUPABASE_URL` e
`SUPABASE_SERVICE_ROLE_KEY`; aplique
`supabase/migrations/20261214120000_ai_usage.sql` e publique a função. Não
coloque secrets do Gemini, RevenueCat ou Supabase no frontend ou no repositório.

As regras iniciais do Firestore estão em `firestore.rules`. Para compilar os
projetos nativos Capacitor, configure Android/iOS e use os scripts `cap:*`.
