export function summarize(meter, start, end) {
  const hours = (end - start) / 3600000
  const total = meter?.summary?.quantity
  if (!Number.isInteger(hours) || hours < 1 || meter?.aggregation !== 'sum' ||
      Date.parse(meter.start_at) !== start || Date.parse(meter.end_at) !== end ||
      !Number.isFinite(total) || total < 0) throw Error('invalid_meter')
  const average = total / hours
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString(),
    hours, byte_hours: total, average_bytes: average, free_limit_bytes: 1e9,
    percent: average / 1e7, threshold: [100,90,80].find(n => average >= n * 1e7) ?? 0 }
}
