-- Cho phép đọc bảng member_confirmations công khai (anon) để app bật trạng thái xác nhận,
-- và đảm bảo Admin (authenticated) toàn quyền xác nhận / gỡ xác nhận qua RPC confirm_member.

grant select on public.member_confirmations to anon, authenticated;

drop policy if exists "public read member_confirmations" on public.member_confirmations;
create policy "public read member_confirmations" on public.member_confirmations
  for select to anon using (true);

grant execute on function public.confirm_member(text, text, text, integer, text, text) to authenticated;
