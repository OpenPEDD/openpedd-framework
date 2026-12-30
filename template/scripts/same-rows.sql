-- Rows that differ only in their number and their dates: alike things kept one by one, that are a quantity (ARCH-40).
-- On a local database with the example data; it writes nothing.
--
--   psql "$DATABASE_URL" -f scripts/same-rows.sql
--
-- A line is a question, not an error: a list of settings may repeat a value. With no data there is nothing to compare: the
-- first table says how many rows were looked at.
create or replace function pg_temp.same_rows() returns table ("table" text, "rows" bigint, "different" bigint)
language plpgsql as $$
declare
  t record;
  own text[];
  row_text text;
begin
  for t in
    select c.oid, n.nspname, c.relname
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind = 'r'
       and n.nspname not in ('pg_catalog', 'information_schema', 'auth', 'storage', 'extensions', 'realtime', 'vault', 'drizzle')
       and n.nspname not like 'pg\_%'
     order by n.nspname, c.relname
  loop
    -- Its key when it is one column, what is generated, and when and by whom it was made.
    select array_agg(a.attname::text) into own
      from pg_attribute a
     where a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
       and (a.attgenerated <> '' or a.attname in ('id', 'version', 'created_at', 'updated_at', 'created_by', 'updated_by')
            or exists (select 1 from pg_constraint k
                        where k.conrelid = t.oid and k.contype = 'p' and k.conkey = array[a.attnum]));
    row_text := format('to_jsonb(r) - %L::text[]', coalesce(own, '{}'));
    -- A record kept as JSON has its number inside too.
    if exists (select 1 from pg_attribute where attrelid = t.oid and attname = 'data' and atttypid = 'jsonb'::regtype) then
      row_text := format(
        '(%s) || jsonb_build_object(''data'', case when jsonb_typeof(r.data) = ''object'' then r.data - ''id'' else r.data end)', row_text);
    end if;
    return query execute format('select %L::text, count(*), count(distinct %s) from %I.%I r', concat(nullif(t.nspname, 'public') || '.', t.relname), row_text, t.nspname, t.relname);
  end loop;
end $$;

select count(*) as "tables", count(*) filter (where "rows" = 0) as "empty", sum("rows") as "rows looked at" from pg_temp.same_rows();

select * from pg_temp.same_rows()
 where "rows" >= 5 and "rows" >= "different" * 1.5
 order by "rows"::numeric / greatest("different", 1) desc;
