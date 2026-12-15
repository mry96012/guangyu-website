-- 光宇方向會員系統：在 Supabase 後台 SQL Editor 貼上執行一次即可
-- 還原：drop table payments, reports, charts, subscriptions, profiles cascade;

create extension if not exists pgcrypto;

-- 會員基本資料
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  birth_date date,
  birth_hour smallint check (birth_hour between 0 and 23),
  gender text check (gender in ('female','male','other')),
  notify_daily boolean not null default true,
  notify_line boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 訂閱（只有伺服器 service role 能寫）
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('star','light')),
  cycle text not null check (cycle in ('month','year')),
  amount integer not null,
  status text not null default 'pending' check (status in ('pending','active','past_due','canceled','failed')),
  merchant_trade_no text not null unique,
  ecpay_trade_no text,
  card_last4 text,
  current_period_end timestamptz,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id);

-- 每次扣款紀錄
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  merchant_trade_no text not null,
  rtn_code text,
  rtn_msg text,
  amount integer,
  times integer,
  raw jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payments_user_idx on public.payments(user_id);

-- 命盤
create table if not exists public.charts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  birth_date date not null,
  birth_hour smallint check (birth_hour between 0 and 23),
  gender text check (gender in ('female','male','other')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists charts_user_idx on public.charts(user_id);

-- 書面報告（老師在後台新增，file_url 放 Storage 或雲端連結）
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_url text,
  delivered_at timestamptz not null default now()
);
create index if not exists reports_user_idx on public.reports(user_id);

-- 目前有效方案
create or replace function public.current_plan(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((
    select plan from subscriptions
    where user_id = uid and (
      (status in ('active','past_due') and (current_period_end is null or current_period_end > now() - interval '3 days'))
      or (status = 'canceled' and current_period_end > now())
    )
    order by case plan when 'light' then 0 else 1 end limit 1
  ), 'free');
$$;

-- 命盤數量上限：免費 1、星辰 5、光宇 10（改這裡要同步 src/lib/member/plans.ts）
create or replace function public.enforce_chart_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim int; cnt int;
begin
  lim := case public.current_plan(new.user_id) when 'light' then 10 when 'star' then 5 else 1 end;
  select count(*) into cnt from charts where user_id = new.user_id;
  if cnt >= lim then
    raise exception 'CHART_LIMIT' using hint = '已達目前方案的命盤數量上限';
  end if;
  return new;
end $$;
drop trigger if exists charts_limit on public.charts;
create trigger charts_limit before insert on public.charts
  for each row execute function public.enforce_chart_limit();

-- 註冊時自動建立 profile
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 權限：會員只看得到自己的資料
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.charts enable row level security;
alter table public.reports enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own subs read" on public.subscriptions;
create policy "own subs read" on public.subscriptions for select using (auth.uid() = user_id);

drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments for select using (auth.uid() = user_id);

drop policy if exists "own charts read" on public.charts;
create policy "own charts read" on public.charts for select using (auth.uid() = user_id);
drop policy if exists "own charts insert" on public.charts;
create policy "own charts insert" on public.charts for insert with check (auth.uid() = user_id);
drop policy if exists "own charts update" on public.charts;
create policy "own charts update" on public.charts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own charts delete" on public.charts;
create policy "own charts delete" on public.charts for delete using (auth.uid() = user_id);

drop policy if exists "own reports read" on public.reports;
create policy "own reports read" on public.reports for select using (auth.uid() = user_id);
