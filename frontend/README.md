This directory contains the Next.js frontend for Probe Triggered Dynamic RAG.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Supabase authentication deployment

Set `NEXT_PUBLIC_APP_URL` to the canonical app origin in the deployment
environment (for example, `https://app.example.com`). Production signup requires
this value and HTTPS; local development defaults to `http://localhost:3000`.
Add `<app-origin>/auth/callback` to the Supabase project's allowed redirect URLs
so email confirmation can return to the application.

The frontend uses only `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Build-time
validation rejects other `NEXT_PUBLIC_SUPABASE_*` variables and any key that
does not use Supabase's `sb_publishable_` format. A service-role key is not
needed for this frontend; never set one under a `NEXT_PUBLIC_` name.

## Chat setup

The chat stores conversations and messages in Supabase. Before using `/chat`,
apply [`supabase/migrations/20261124000000_chat_history.sql`](./supabase/migrations/20261124000000_chat_history.sql)
to the project's SQL editor. The migration enables row-level security and
restricts both tables to the signed-in owner.

Set `FASTAPI_BASE_URL`, `FASTAPI_GENERATE_PATH`, and `FASTAPI_API_SECRET` in
the server environment. `FASTAPI_API_SECRET` must contain the same strong secret
configured in the FastAPI environment. Never use a `NEXT_PUBLIC_` prefix for
any FastAPI variable or secret. Keep these variables server-side; the Next.js
API route is the only frontend component that calls FastAPI.

Each submitted question is sent as a standalone prompt using the backend's
`/generate` contract. Conversation history is persisted for display and retry,
but the current backend does not accept conversation context or stream tokens.
If generation fails after the user message is saved, the chat offers a retry
for that saved prompt.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
