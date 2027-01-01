-- Free plan, cycle starts on day 25 (UTC assumption from Dashboard).
-- One observation per hour. Missing observations never count as zero.
create table quota_monitor.hourly_storage (
  hour_utc timestamptz primary key,
  observed_at timestamptz not null,
  bytes bigint not null check (bytes >= 0),
  objects bigint not null check (objects >= 0)
);
revoke all on quota_monitor.hourly_storage from public, anon, authenticated;

create function quota_monitor.sample_storage() returns void
language plpgsql security invoker set search_path='' set timezone='UTC' as $$
begin
  insert into quota_monitor.hourly_storage
  select date_trunc('hour',now()), now(),
         coalesce(sum((metadata->>'size')::bigint),0), count(*)
  from storage.objects
  having count(*) = count(metadata->>'size')
  on conflict (hour_utc) do nothing;
  if not exists(select from quota_monitor.hourly_storage where hour_utc=date_trunc('hour',now())) then
    raise exception 'Incomplete Storage metadata';
  end if;
  delete from quota_monitor.hourly_storage where hour_utc < now()-interval '90 days';
end $$;

create function quota_monitor.storage_estimate(at_time timestamptz default now())
returns table(cycle_start timestamptz, first_sample timestamptz, last_sample timestamptz,
  sampled_hours bigint, elapsed_slots bigint, missing_hours bigint,
  gb_hours numeric, average_gb numeric, percent numeric, threshold integer, fresh boolean)
language sql stable security invoker set search_path='' set timezone='UTC' as $$
  with cycle as (
    select date_trunc('month',at_time-interval '24 days')+interval '24 days' as start_at
  ), usage as (
    select min(observed_at) first_at,max(observed_at) last_at,count(*) n,
           sum(bytes)/1e9 total,avg(bytes)/1e9 mean
    from quota_monitor.hourly_storage,cycle
    where hour_utc>=start_at and observed_at<=at_time
  ), period as (
    select start_at,1+floor(extract(epoch from at_time-start_at)/3600)::bigint slots from cycle
  )
  select start_at,first_at,last_at,n,slots,slots-n,total,mean,mean*100,
    case when mean>=1 then 100 when mean>=0.9 then 90 when mean>=0.8 then 80
         when mean is not null then 0 end,
    coalesce(last_at>at_time-interval '2 hours',false)
  from period,usage
$$;
revoke all on function quota_monitor.sample_storage() from public,anon,authenticated;
revoke all on function quota_monitor.storage_estimate(timestamptz) from public,anon,authenticated;
select quota_monitor.sample_storage();
select cron.schedule('uda-storage-hourly','15 * * * *','select quota_monitor.sample_storage()');
