-- Our Little Christmas — Supabase PostgreSQL schema
-- Chạy file này trong Supabase SQL Editor khi bạn sẵn sàng bật lưu trữ dữ liệu.

create table if not exists public.profiles (
  character_id text primary key check (character_id in ('hiu', 'be')),
  display_name text not null,
  created_at timestamptz not null default now()
);

insert into public.profiles (character_id, display_name)
values
  ('hiu', 'Híu'),
  ('be', 'Bé')
on conflict (character_id) do nothing;

create table if not exists public.player_positions (
  character_id text primary key references public.profiles(character_id) on delete cascade,
  x double precision not null default 0,
  y double precision not null default 0,
  z double precision not null default 2.4,
  rotation_y double precision not null default 0,
  updated_at timestamptz not null default now()
);

-- Bảng mở rộng cho giai đoạn sau (thư, quà hẹn giờ, ảnh kỷ niệm trên quả châu):
-- create table if not exists public.memories (...);
