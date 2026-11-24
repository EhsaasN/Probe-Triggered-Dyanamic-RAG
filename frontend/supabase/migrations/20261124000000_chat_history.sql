create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  reply_to_message_id uuid,
  content text not null,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, conversation_id, user_id),
  check (
    (role = 'user' and reply_to_message_id is null)
    or (role = 'assistant' and reply_to_message_id is not null)
  ),
  foreign key (reply_to_message_id, conversation_id, user_id)
    references public.messages (id, conversation_id, user_id)
    on delete cascade
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

create unique index if not exists messages_one_reply_per_user_message_idx
  on public.messages (reply_to_message_id)
  where reply_to_message_id is not null;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "Users manage their own conversations"
  on public.conversations
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users read messages in their conversations"
  on public.messages
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.conversations
      where conversations.id = messages.conversation_id
        and conversations.user_id = (select auth.uid())
    )
  );

create policy "Users create messages in their conversations"
  on public.messages
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.conversations
      where conversations.id = messages.conversation_id
        and conversations.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
