-- Cho phép mọi người (không cần đăng nhập, vai trò anon) được:
--   1. Xem cây gia phả (members, app_settings, member_media, member_stories)
--   2. Gửi đề xuất chỉnh sửa (insert vào pending_requests)
-- Chỉ Admin (authenticated với app_metadata.role = 'admin') mới có quyền xác nhận, duyệt đề xuất, sửa/xóa dữ liệu gốc.

drop policy if exists "public read members" on public.members;
create policy "public read members" on public.members
  for select to anon using (true);

drop policy if exists "public read app_settings" on public.app_settings;
create policy "public read app_settings" on public.app_settings
  for select to anon using (true);

drop policy if exists "public insert pending_requests" on public.pending_requests;
create policy "public insert pending_requests" on public.pending_requests
  for insert to anon with check (true);

drop policy if exists "public read pending_requests" on public.pending_requests;
create policy "public read pending_requests" on public.pending_requests
  for select to anon using (true);

do $$
begin
  if to_regclass('public.member_media') is not null then
    execute 'drop policy if exists "public read member_media" on public.member_media';
    execute 'create policy "public read member_media" on public.member_media for select to anon using (true)';
  end if;
  if to_regclass('public.member_stories') is not null then
    execute 'drop policy if exists "public read member_stories" on public.member_stories';
    execute 'create policy "public read member_stories" on public.member_stories for select to anon using (true)';
  end if;
end $$;
