-- Cho phép thành viên công khai (anon, không cần đăng nhập):
--   1. Đọc dữ liệu gia phả & gửi đề xuất chỉnh sửa
--   2. Chụp/tải ảnh mộ phần vào thư mục mo/ trên bucket gia-pha-media

grant select on public.members, public.app_settings, public.member_media, public.member_stories to anon;
grant insert, select on public.pending_requests to anon;

-- Storage: cho phép anon đọc signed URL và tải ảnh mới vào thư mục mo/
drop policy if exists "gia-pha-media anon read" on storage.objects;
create policy "gia-pha-media anon read" on storage.objects
  for select to anon using (bucket_id = 'gia-pha-media');

drop policy if exists "gia-pha-media anon mo insert" on storage.objects;
create policy "gia-pha-media anon mo insert" on storage.objects
  for insert to anon
  with check (bucket_id = 'gia-pha-media' and (storage.foldername(name))[1] = 'mo');

-- Cập nhật add_grave_photo để cả anon (thành viên chưa đăng nhập) cũng lưu được ảnh mộ (vẫn bắt buộc tên người tải & tối đa 3 ảnh/người)
create or replace function public.add_grave_photo(p_member_id text, p_url text, p_caption text, p_ten_nguoi_tai text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_count integer; v_id uuid;
begin
  if coalesce(trim(p_ten_nguoi_tai), '') = '' then
    raise exception 'Phai dien ten nguoi tai anh';
  end if;
  if coalesce(trim(p_url), '') !~ ('^mo/' || p_member_id || '/') then
    raise exception 'Duong dan anh mo khong hop le';
  end if;
  perform pg_advisory_xact_lock(hashtext('add_grave_photo:' || p_member_id));
  select count(*) into v_count from public.member_media
   where member_media.member_id = p_member_id and kind = 'mo';
  if v_count >= 3 then
    raise exception 'Toi da 3 anh mo moi nguoi';
  end if;
  insert into public.member_media (member_id, kind, url, caption, uploaded_by)
  values (p_member_id, 'mo', p_url, nullif(trim(coalesce(p_caption, '')), ''), trim(p_ten_nguoi_tai))
  returning id into v_id;
  perform public.log_member_change(
    p_member_id,
    'anh_mo',
    null,
    coalesce(nullif(trim(p_caption), ''), 'Anh mo'),
    trim(p_ten_nguoi_tai),
    'member_direct',
    'Them anh mo'
  );
  return v_id;
end $$;

grant execute on function public.add_grave_photo(text,text,text,text) to anon, authenticated;
