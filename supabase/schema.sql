-- ============================================================================
-- TỔ CHUYÊN MÔN 360 — SUPABASE POSTGRESQL SCHEMA + ROW LEVEL SECURITY (RLS)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Bảng hồ sơ người dùng (gắn với auth.users) & phân quyền Tổ trưởng / Giáo viên
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  role text not null default 'giao_vien' check (role in ('to_truong', 'giao_vien')),
  created_at timestamptz not null default now()
);

-- Tự động tạo hồ sơ khi giáo viên đăng ký tài khoản mới
-- (Người đăng ký đầu tiên tự động là 'to_truong', các tài khoản sau là 'giao_vien')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  existing_count int;
begin
  select count(*) into existing_count from public.user_profiles;
  insert into public.user_profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when existing_count = 0 then 'to_truong' else 'giao_vien' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Thiết lập chung của Tổ (1 dòng duy nhất id = 1)
create table if not exists public.tcm_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default 'Trường PT DTNT tỉnh Tây Ninh',
  dept_name text not null default 'Tổ Toán – Tin',
  leader_name text not null default 'Nguyễn Minh Trí',
  school_year text not null default '2026-2027',
  semester text not null default 'Học kỳ 1',
  school_level text not null default 'THPT',
  start_date date default '2026-09-05',
  warn_due_days int not null default 3,
  warn_meeting_days int not null default 14,
  warn_fail_pct numeric not null default 15,
  report_proposals text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.tcm_settings (id) values (1) on conflict (id) do nothing;

-- 3. Danh sách giáo viên
create table if not exists public.tcm_teachers (
  id uuid primary key default gen_random_uuid(),
  code text not null default '',
  full_name text not null,
  subject text not null default 'Toán',
  position text not null default 'Thành viên',
  phone text default '',
  qualification text default '',
  note text default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 4. Phân công giảng dạy & khối lượng
create table if not exists public.tcm_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_name text not null,
  subject text not null default 'Toán',
  classes text not null default '',
  weekly_periods numeric not null default 0,
  position text not null default 'Thành viên',
  reduced_periods numeric not null default 0,
  extra_periods numeric not null default 0,
  note text default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 5. Quản lý công việc của tổ
create table if not exists public.tcm_tasks (
  id uuid primary key default gen_random_uuid(),
  code text not null default '',
  title text not null,
  owner text not null default '',
  collaborators text default '',
  assigned_date date,
  due_date date,
  priority text not null default 'Trung bình',
  deliverable text default '',
  evidence_url text default '',
  status text not null default 'Chưa làm',
  progress int not null default 0 check (progress >= 0 and progress <= 100),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 6. Tiến độ chương trình theo lớp / tuần
create table if not exists public.tcm_progress (
  id uuid primary key default gen_random_uuid(),
  subject text not null default 'Toán',
  grade text not null default '10',
  class_name text not null default '',
  teacher_name text not null default '',
  week_num int not null default 1,
  planned_content text default '',
  actual_content text default '',
  planned_periods numeric not null default 0,
  actual_periods numeric not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 7. Nhật ký sinh hoạt chuyên môn
create table if not exists public.tcm_meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_date date not null,
  format text not null default 'Trực tiếp',
  topic text not null,
  difficulties text default '',
  solutions text default '',
  assignee text default '',
  deadline date,
  evidence text default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 8. Chất lượng học sinh theo lớp / môn
create table if not exists public.tcm_quality (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  subject text not null default 'Toán',
  total_students int not null default 0,
  init_tot int not null default 0,
  init_kha int not null default 0,
  init_dat int not null default 0,
  init_chuadat int not null default 0,
  mid_tot int not null default 0,
  mid_kha int not null default 0,
  mid_dat int not null default 0,
  mid_chuadat int not null default 0,
  final_tot int not null default 0,
  final_kha int not null default 0,
  final_dat int not null default 0,
  final_chuadat int not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 9. Danh sách học sinh cần phụ đạo / bồi dưỡng
create table if not exists public.tcm_support_students (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  class_name text not null default '',
  subject text not null default 'Toán',
  reason text not null default 'Chưa đạt yêu cầu',
  support_plan text default '',
  teacher_name text default '',
  start_date date,
  note text default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- BẬT ROW LEVEL SECURITY (RLS) & PHÂN QUYỀN CHO CẢ TỔ CHUYÊN MÔN
-- Quy tắc: Mọi giáo viên đã đăng nhập đều xem và cập nhật được tiến độ, công việc,
-- chất lượng lớp mình; riêng Thiết lập hệ thống và Xóa GV chỉ Tổ trưởng được sửa.
-- ============================================================================

create or replace function public.is_dept_leader()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role = 'to_truong'
  );
$$;

alter table public.user_profiles enable row level security;
alter table public.tcm_settings enable row level security;
alter table public.tcm_teachers enable row level security;
alter table public.tcm_assignments enable row level security;
alter table public.tcm_tasks enable row level security;
alter table public.tcm_progress enable row level security;
alter table public.tcm_meetings enable row level security;
alter table public.tcm_quality enable row level security;
alter table public.tcm_support_students enable row level security;

-- user_profiles
create policy "Authenticated users read profiles" on public.user_profiles
  for select to authenticated using (true);
create policy "Users update own profile" on public.user_profiles
  for update to authenticated using (auth.uid() = id);
create policy "Leader manages roles" on public.user_profiles
  for update to authenticated using (public.is_dept_leader());

-- tcm_settings (ai đăng nhập cũng xem; chỉ Tổ trưởng được cập nhật)
create policy "Auth read settings" on public.tcm_settings
  for select to authenticated using (true);
create policy "Leader update settings" on public.tcm_settings
  for all to authenticated using (public.is_dept_leader()) with check (public.is_dept_leader());

-- tcm_teachers & tcm_assignments (cả tổ xem; Tổ trưởng quản lý)
create policy "Auth read teachers" on public.tcm_teachers
  for select to authenticated using (true);
create policy "Leader write teachers" on public.tcm_teachers
  for all to authenticated using (public.is_dept_leader()) with check (public.is_dept_leader());

create policy "Auth read assignments" on public.tcm_assignments
  for select to authenticated using (true);
create policy "Leader write assignments" on public.tcm_assignments
  for all to authenticated using (public.is_dept_leader()) with check (public.is_dept_leader());

-- tcm_tasks, tcm_progress, tcm_meetings, tcm_quality, tcm_support_students
-- (Tất cả giáo viên trong tổ đã đăng nhập đều có thể thêm & cập nhật; xóa do Tổ trưởng hoặc người tạo)
do $$
declare
  tbl text;
begin
  foreach tbl in array array['tcm_tasks', 'tcm_progress', 'tcm_meetings', 'tcm_quality', 'tcm_support_students'] loop
    execute format('create policy "Auth read %1$s" on public.%1$s for select to authenticated using (true)', tbl);
    execute format('create policy "Auth insert %1$s" on public.%1$s for insert to authenticated with check (true)', tbl);
    execute format('create policy "Auth update %1$s" on public.%1$s for update to authenticated using (true)', tbl);
    execute format('create policy "Owner or leader delete %1$s" on public.%1$s for delete to authenticated using (public.is_dept_leader() or created_by = auth.uid() or created_by is null)', tbl);
  end loop;
end $$;
