import postgres from "npm:postgres@3.4.7"
import { summarize } from "./usage.mjs"

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, idle_timeout: 10 })
const root = "https://api.supabase.com/v2/organizations/nqbqpzjcyieuzjbqidvn"
async function measure() {
  const token = Deno.env.get("UDA_QUOTA_TOKEN")?.trim()
  if (!token) throw Error("missing_token")
  async function read(path: string) {
    const response = await fetch(root + path, { redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { Authorization: "Bearer " + token } })
    if (!response.ok) {
      const stage = path.startsWith("/billing") ? "billing" : "usage"
      const body = await response.text()
      const reason = /this endpoint (?:is )?not available/i.test(body) ? "unavailable" : /billing_read|analytics_usage_read|organization_admin_read|insufficient_scope|permission|privileges|not authorized|cloudflare|beta|feature flag|allowlist/i.exec(body)?.[0].toLowerCase().replaceAll(" ", "_") ?? (response.headers.get("content-type")?.includes("json") ? "json" : "other")
      throw Error(stage + "_" + response.status + "_" + reason)
    }
    return (await response.json()).data.attributes
  }
  const subscription = await read("/billing/subscription")
  if (subscription.plan.id !== "free") throw Error("check_plan")
  const hour = 3600000
  const start = Math.floor(Date.parse(subscription.billing_cycle.start) / hour) * hour
  const end = Math.floor(Date.now() / hour) * hour
  if (!(start < end && end <= Date.parse(subscription.billing_cycle.end))) throw Error("check_cycle")
  const query = new URLSearchParams({ start_at: new Date(start).toISOString(), end_at: new Date(end).toISOString() })
  return summarize(await read("/usage/meters/storage_size?" + query), start, end)
}

Deno.serve(async req => {
  const nonce = req.headers.get("x-quota-nonce") ?? ""
  if (req.method !== "POST" || !/^[a-f0-9-]{72}$/.test(nonce)) return new Response(null,{status:403})
  const [row] = await sql`update quota_monitor.checks set nonce_hash=null
    where nonce_hash=sha256(convert_to(${nonce}::text,'UTF8')) and created_at > now()-interval '3 minutes' returning id`
  if (!row) return new Response(null,{status:403})
  let status = "ok", result = null
  try { result = await measure() }
  catch (err) {
    const msg = err instanceof Error ? err.message : ""
    status = /^(missing_token|(billing|usage)_\d{3}_[a-z_]+|invalid_meter|check_plan|check_cycle)$/.test(msg) ? msg : "request_failed"
  }
  await sql`update quota_monitor.checks set status=${status},result=${JSON.stringify(result)}::text::jsonb where id=${row.id}`
  return new Response(null,{status:204})
})
