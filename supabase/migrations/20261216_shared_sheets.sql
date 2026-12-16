-- Jogadores da mesma campanha consultam (só leitura) as fichas uns dos outros.
-- O mestre pode privar uma ficha. A marca fica fora de campaign_agents para
-- continuar valendo se o jogador sair e entrar de novo.
create table public.gm_private_agents (
  campaign_id uuid not null references public.gm_campaigns(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  primary key (campaign_id, agent_id)
);

create function public.is_agent_private(campaign uuid, agent uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.gm_private_agents p where p.campaign_id = campaign and p.agent_id = agent);
$$;
create function public.is_agent_shared(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaign_agents m
    where m.agent_id = target
      and public.is_campaign_player(m.campaign_id)
      and not public.is_agent_private(m.campaign_id, m.agent_id)
  );
$$;
revoke all on function public.is_agent_private(uuid, uuid), public.is_agent_shared(uuid) from public, anon;
grant execute on function public.is_agent_private(uuid, uuid), public.is_agent_shared(uuid) to authenticated;

alter table public.gm_private_agents enable row level security;
revoke all on public.gm_private_agents from anon, authenticated;
grant select, insert, delete on public.gm_private_agents to authenticated;
create policy private_agents_gm on public.gm_private_agents for all to authenticated
  using (public.is_campaign_gm(campaign_id)) with check (public.is_campaign_gm(campaign_id));

-- Só a leitura muda: editar continua restrito ao dono e ao mestre.
drop policy agents_read on public.agents;
create policy agents_read on public.agents for select to authenticated
  using (owner_id = auth.uid() or public.is_agent_gm(id) or public.is_agent_shared(id));

drop policy members_read on public.campaign_agents;
create policy members_read on public.campaign_agents for select to authenticated
  using (
    public.is_campaign_gm(campaign_id)
    or exists (select 1 from public.agents a where a.id = agent_id and a.owner_id = auth.uid())
    or (public.is_campaign_player(campaign_id) and not public.is_agent_private(campaign_id, agent_id))
  );

notify pgrst, 'reload schema';
