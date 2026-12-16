-- Fichas dos jogadores. Nenhuma política aqui dá a um jogador acesso a gm_campaigns ou gm_entries.
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 300000),
  updated_at timestamptz not null default now()
);
create table public.gm_invites (
  campaign_id uuid primary key,
  owner_id uuid not null default auth.uid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  foreign key (campaign_id, owner_id) references public.gm_campaigns(id, owner_id) on delete cascade
);
create table public.campaign_agents (
  campaign_id uuid not null references public.gm_campaigns(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (campaign_id, agent_id)
);
create table public.campaign_rolls (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.gm_campaigns(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null check (char_length(label) <= 200),
  expression text not null check (char_length(expression) <= 100),
  total integer not null,
  created_at timestamptz not null default now()
);
create table public.gm_combats (
  campaign_id uuid primary key,
  owner_id uuid not null default auth.uid(),
  data jsonb not null check (octet_length(data::text) <= 100000),
  foreign key (campaign_id, owner_id) references public.gm_campaigns(id, owner_id) on delete cascade
);
create table public.homebrew (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('attacks', 'abilities', 'rituals', 'inventory')),
  data jsonb not null check (octet_length(data::text) <= 20000)
);
create index agents_owner_idx on public.agents(owner_id);
create index campaign_agents_agent_idx on public.campaign_agents(agent_id);
create index campaign_rolls_campaign_idx on public.campaign_rolls(campaign_id, created_at desc);

create function public.agent_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner_id <> old.owner_id then raise exception 'O dono da ficha não pode mudar.'; end if;
  new.updated_at = clock_timestamp();
  return new;
end;
$$;
create trigger agent_before_update before update on public.agents
for each row execute function public.agent_before_update();

-- Funções com privilégio do dono do banco: respondem só sim/não ou o nome da campanha.
create function public.is_campaign_gm(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.gm_campaigns where id = target and owner_id = auth.uid());
$$;
create function public.is_agent_gm(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaign_agents m join public.gm_campaigns c on c.id = m.campaign_id
    where m.agent_id = target and c.owner_id = auth.uid()
  );
$$;
create function public.is_campaign_player(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaign_agents m join public.agents a on a.id = m.agent_id
    where m.campaign_id = target and a.owner_id = auth.uid()
  );
$$;
create function public.join_campaign(invite text, agent uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not exists (select 1 from public.agents where id = agent and owner_id = auth.uid()) then
    raise exception 'Escolha um agente seu.';
  end if;
  select campaign_id into target from public.gm_invites where code = upper(trim(invite));
  if target is null then raise exception 'Código de convite inválido.'; end if;
  insert into public.campaign_agents (campaign_id, agent_id) values (target, agent) on conflict do nothing;
end;
$$;
create function public.my_campaigns() returns table (campaign_id uuid, campaign_name text, agent_id uuid)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, m.agent_id
  from public.campaign_agents m
  join public.agents a on a.id = m.agent_id
  join public.gm_campaigns c on c.id = m.campaign_id
  where a.owner_id = auth.uid();
$$;
revoke all on function public.is_campaign_gm(uuid), public.is_agent_gm(uuid), public.is_campaign_player(uuid), public.join_campaign(text, uuid), public.my_campaigns() from public, anon;
grant execute on function public.is_campaign_gm(uuid), public.is_agent_gm(uuid), public.is_campaign_player(uuid), public.join_campaign(text, uuid), public.my_campaigns() to authenticated;

alter table public.agents enable row level security;
alter table public.gm_invites enable row level security;
alter table public.campaign_agents enable row level security;
alter table public.campaign_rolls enable row level security;
alter table public.gm_combats enable row level security;
alter table public.homebrew enable row level security;
revoke all on public.agents, public.gm_invites, public.campaign_agents, public.campaign_rolls, public.gm_combats, public.homebrew from anon, authenticated;
grant select, insert, update, delete on public.agents, public.gm_invites, public.gm_combats, public.homebrew to authenticated;
grant select, delete on public.campaign_agents to authenticated;
grant select, insert on public.campaign_rolls to authenticated;

create policy agents_read on public.agents for select to authenticated using (owner_id = auth.uid() or public.is_agent_gm(id));
create policy agents_create on public.agents for insert to authenticated with check (owner_id = auth.uid());
create policy agents_edit on public.agents for update to authenticated using (owner_id = auth.uid() or public.is_agent_gm(id)) with check (owner_id = auth.uid() or public.is_agent_gm(id));
create policy agents_delete on public.agents for delete to authenticated using (owner_id = auth.uid());

create policy invites_owner on public.gm_invites for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy combats_owner on public.gm_combats for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy homebrew_owner on public.homebrew for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Entrar numa campanha só pela função join_campaign; sair pelo jogador, remover pelo mestre.
create policy members_read on public.campaign_agents for select to authenticated
  using (public.is_campaign_gm(campaign_id) or exists (select 1 from public.agents a where a.id = agent_id and a.owner_id = auth.uid()));
create policy members_delete on public.campaign_agents for delete to authenticated
  using (public.is_campaign_gm(campaign_id) or exists (select 1 from public.agents a where a.id = agent_id and a.owner_id = auth.uid()));

-- Jogador vê só as próprias rolagens; o mestre vê as da campanha dele.
create policy rolls_read on public.campaign_rolls for select to authenticated
  using (user_id = auth.uid() or public.is_campaign_gm(campaign_id));
create policy rolls_create on public.campaign_rolls for insert to authenticated
  with check (user_id = auth.uid() and (public.is_campaign_gm(campaign_id) or public.is_campaign_player(campaign_id)));

alter publication supabase_realtime add table public.agents, public.campaign_rolls;
notify pgrst, 'reload schema';
