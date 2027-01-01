begin;
set local timezone='UTC';
insert into quota_monitor.hourly_storage values
 ('2099-12-24 23:00Z','2099-12-24 23:15Z',2000000000,1),
 ('2099-12-25 00:00Z','2099-12-25 00:15Z',800000000,1),
 ('2099-12-25 02:00Z','2099-12-25 02:15Z',1000000000,1),
 ('2099-12-25 03:00Z','2099-12-25 03:15Z',1200000000,1);
do $$
begin
  if not (select threshold is null and not fresh and sampled_hours=0 from quota_monitor.storage_estimate('2099-12-25 00:01Z')) then raise exception 'Cycle rollover'; end if;
  if not (select threshold=80 and sampled_hours=1 from quota_monitor.storage_estimate('2099-12-25 00:16Z')) then raise exception '80 percent'; end if;
  if not (select threshold=90 and missing_hours=1 and sampled_hours=2 and gb_hours=1.8 and percent=90 from quota_monitor.storage_estimate('2099-12-25 02:20Z')) then raise exception 'Gap average'; end if;
  if not (select threshold=100 and percent=100 and not fresh from quota_monitor.storage_estimate('2099-12-25 06:00Z')) then raise exception 'Stale data'; end if;
end $$;
rollback;
