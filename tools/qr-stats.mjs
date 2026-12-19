// Print QR code visit counts per source, from Workers Analytics Engine.
//
//   CF_ACCOUNT_ID=… CF_API_TOKEN=… npm run qr-stats            # last 90 days
//   CF_ACCOUNT_ID=… CF_API_TOKEN=… npm run qr-stats -- 7       # last 7 days
//
// The token needs one permission: Account › Account Analytics › Read.
// Counts are summed over _sample_interval, so they stay right if Cloudflare
// ever samples the data (it doesn't at this volume).

const account = process.env.CF_ACCOUNT_ID;
const token = process.env.CF_API_TOKEN;
if (!account || !token) {
  console.error("Set CF_ACCOUNT_ID and CF_API_TOKEN (Account Analytics: Read).");
  process.exit(1);
}
const days = Math.max(1, Math.min(90, parseInt(process.argv[2] ?? "90", 10) || 90));

async function query(sql) {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`,
    { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: sql },
  );
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status}: ${text}`);
  return JSON.parse(text).data;
}

const since = `timestamp > NOW() - INTERVAL '${days}' DAY`;
try {
  const totals = await query(
    `SELECT blob1 AS src, SUM(_sample_interval) AS visits FROM citytour_qr_visits
     WHERE ${since} GROUP BY src ORDER BY visits DESC FORMAT JSON`,
  );
  const daily = await query(
    `SELECT toDate(timestamp) AS day, blob1 AS src, SUM(_sample_interval) AS visits
     FROM citytour_qr_visits WHERE ${since} GROUP BY day, src ORDER BY day DESC, src FORMAT JSON`,
  );
  console.log(`QR visits, last ${days} days\n`);
  if (!totals.length) console.log("  (none yet)");
  for (const r of totals) console.log(`  ${r.src.padEnd(12)} ${r.visits}`);
  if (daily.length) {
    console.log("\nBy day");
    for (const r of daily) console.log(`  ${r.day}  ${r.src.padEnd(12)} ${r.visits}`);
  }
} catch (e) {
  // The dataset does not exist until the first scan writes to it.
  console.error(String(e.message).includes("citytour_qr_visits") ? "No visits recorded yet." : e.message);
  process.exit(1);
}
