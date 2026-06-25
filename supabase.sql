-- ─────────────────────────────────────────────
--  Execute este SQL no Supabase SQL Editor
--  (https://supabase.com → seu projeto → SQL Editor)
-- ─────────────────────────────────────────────

-- TABELA: equipe (usuários/membros)
create table if not exists equipe (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  username   text not null unique,
  senha      text not null,
  created_at timestamptz default now()
);

-- TABELA: processos
create table if not exists processos (
  id          uuid primary key default gen_random_uuid(),
  numero      text,
  vencimento  date,
  sistema     text check (sistema in ('SAJ','PJE')),
  indiciado   text,
  descricao   text,
  responsavel text,
  status      text default 'Não iniciado' check (status in ('Não iniciado','Em andamento','Concluído')),
  created_at  timestamptz default now()
);

-- Desativar RLS (acesso público via anon key — ok para rede interna)
alter table equipe    disable row level security;
alter table processos disable row level security;

-- ─────────────────────────────────────────────
--  MEMBROS INICIAIS DA EQUIPE
--  (troque as senhas antes de usar em produção!)
-- ─────────────────────────────────────────────
insert into equipe (nome, username, senha) values
  ('Juliana',  'juliana',  '1234'),
  ('Ana',      'ana',      '1234'),
  ('Bruno',    'bruno',    '1234'),
  ('Carlos',   'carlos',   '1234'),
  ('Fernanda', 'fernanda', '1234'),
  ('Lucas',    'lucas',    '1234'),
  ('Mariana',  'mariana',  '1234');
