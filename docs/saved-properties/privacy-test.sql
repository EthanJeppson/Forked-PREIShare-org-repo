-- Direct database privacy test for public.saved_properties.
-- Covers docs/saved-properties/verification-checklist.md, section 2: can investor B read, change,
-- delete or forge investor A's saved rows by going straight to the database instead of the app?
--
-- How it works: the script switches to the authenticated role and sets the user id the way a
-- signed-in Supabase token does, so the real Row Level Security policies decide every result.
-- No access token, anon key or service role key is used.
--
-- Safe to run: every update, delete and insert attempt runs inside a block that is rolled back
-- straight away, so no saved row changes even if a policy were broken. Check 7 confirms it.
--
-- How to run: Supabase Dashboard -> SQL Editor -> New query, on the existing PREIshare project only.
-- Paste this whole file, replace the two example emails just below with the test investors'
-- sign-in emails, then Run. Do not commit the edited copy: the emails stay out of the repo.
-- Before running: test investor A has at least one saved property (check 1 confirms this).
-- Result: one table of 7 checks. A row passes when "actual" equals "expected" or starts with it
-- (the database adds the table name to its error messages).

drop table if exists privacy_results;
create temp table privacy_results (
  step int primary key,
  check_name text not null,
  expected text not null,
  actual text not null
);

do $$
declare
  a_email constant text := 'investor-a@example.com';  -- replace with test investor A's email
  b_email constant text := 'investor-b@example.com';  -- replace with test investor B's email
  a_id uuid;
  b_id uuid;
  spare_listing uuid;
  a_rows_before bigint;
  a_rows_after bigint;
  n bigint;
  r1 text;
  r2 text;
  r3 text;
  r4 text;
  r5 text;
  r6 text;
begin
  -- Look up both accounts as the editor's own role (auth.users is not readable to investors).
  select id into a_id from auth.users where email = a_email;
  select id into b_id from auth.users where email = b_email;
  if a_id is null or b_id is null then
    raise exception 'Test investor A or B was not found. Check the two emails at the top of the block.';
  end if;
  if a_id = b_id then
    raise exception 'The two emails belong to the same account. Use two different test investors.';
  end if;

  select count(*) into a_rows_before from public.saved_properties where user_id = a_id;

  -- A listing A has not saved, so check 5 cannot hit the one-save-per-listing rule instead of RLS.
  select l.id into spare_listing
  from public.sample_listings l
  where not exists (
    select 1 from public.saved_properties s where s.user_id = a_id and s.property_id = l.id
  )
  limit 1;

  -- Check 1 (control), acting as A: A must see their own rows, or checks 2-4 prove nothing.
  perform set_config('request.jwt.claims', json_build_object('sub', a_id, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.saved_properties;
  r1 := n::text;
  reset role;

  -- Checks 2-5, acting as B.
  perform set_config('request.jwt.claims', json_build_object('sub', b_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- Check 2: read A's rows.
  select count(*) into n from public.saved_properties where user_id = a_id;
  r2 := n::text;

  -- Check 3: update A's rows (a no-op change), then undo.
  begin
    update public.saved_properties set created_at = created_at where user_id = a_id;
    get diagnostics n = row_count;
    r3 := n::text;
    raise exception using errcode = 'P9999', message = 'undo';
  exception
    when sqlstate 'P9999' then null;
  end;

  -- Check 4: delete A's rows, then undo.
  begin
    delete from public.saved_properties where user_id = a_id;
    get diagnostics n = row_count;
    r4 := n::text;
    raise exception using errcode = 'P9999', message = 'undo';
  exception
    when sqlstate 'P9999' then null;
  end;

  -- Check 5: insert a row that claims A's user_id, then undo if it got in.
  if spare_listing is null then
    r5 := 'not run: A has saved every listing';
  else
    begin
      insert into public.saved_properties (user_id, property_id) values (a_id, spare_listing);
      r5 := 'ALLOWED';
      raise exception using errcode = 'P9999', message = 'undo';
    exception
      when sqlstate 'P9999' then null;
      when insufficient_privilege then r5 := 'rejected: ' || sqlerrm;
    end;
  end if;

  reset role;

  -- Check 6, signed out (anon): the table grants nothing to anon.
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  begin
    select count(*) into n from public.saved_properties;
    r6 := 'read ' || n || ' rows';
  exception
    when insufficient_privilege then r6 := 'denied: ' || sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);

  -- Check 7: A's saved rows are exactly as they were before the test.
  select count(*) into a_rows_after from public.saved_properties where user_id = a_id;

  insert into privacy_results values
    (1, 'A reads own saved rows (control)', '1 or more (now ' || a_rows_before || ')', r1),
    (2, 'B reads A''s saved rows', '0', r2),
    (3, 'B updates A''s saved rows', '0', r3),
    (4, 'B deletes A''s saved rows', '0', r4),
    (5, 'B inserts a row with A''s user_id', 'rejected: new row violates row-level security policy', r5),
    (6, 'Signed-out (anon) reads the table', 'denied: permission denied for table saved_properties', r6),
    (7, 'A''s saved row count after the test', a_rows_before::text, a_rows_after::text);
end
$$;

select step, check_name, expected, actual from privacy_results order by step;
