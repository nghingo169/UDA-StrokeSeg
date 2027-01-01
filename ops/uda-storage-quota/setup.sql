create extension if not exists pg_cron;
create extension if not exists pg_net;
create schema quota_monitor;
revoke all on schema quota_monitor from public,anon,authenticated;
create table quota_monitor.checks (
 id bigint generated always as identity primary key,
 created_at timestamptz default now() not null,
 nonce_hash bytea, status text not null default 'pending', result jsonb
);
create function quota_monitor.refresh_storage() returns void language plpgsql
security invoker set search_path='' as $$
declare nonce text := gen_random_uuid()::text || gen_random_uuid()::text;
begin
 delete from quota_monitor.checks where created_at < now()-interval '60 days';
 update quota_monitor.checks set status='timeout',nonce_hash=null where status='pending' and created_at<now()-interval '5 minutes';
 insert into quota_monitor.checks(nonce_hash) values(sha256(convert_to(nonce,'UTF8')));
 perform net.http_post(url:='https://bikgvqxqrgaioudpekvk.supabase.co/functions/v1/uda-storage-quota',
 headers:=jsonb_build_object('Content-Type','application/json','x-quota-nonce',nonce),body:='{}'::jsonb,timeout_milliseconds:=45000);
end $$;
revoke all on function quota_monitor.refresh_storage() from public,anon,authenticated;
select cron.schedule('uda-storage-quota','12 * * * *','select quota_monitor.refresh_storage()');
