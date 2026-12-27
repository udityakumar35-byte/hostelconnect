// Concurrent Load Test for HostelConnect (100+ simultaneous users)
// Usage:
//   node scripts/load-test.mjs
//   node scripts/load-test.mjs --users=150 --ramp=2000 --frontend=http://localhost:5173 --api=http://localhost:8081/api

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, v] = arg.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  })
);

const USERS = Number(args.users || process.env.LOAD_USERS || 120);
const RAMP_MS = Number(args.ramp ?? process.env.LOAD_RAMP_MS ?? 2000);
const FRONTEND = (args.frontend || process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
const API = (args.api || process.env.API_URL || "http://localhost:8081/api").replace(/\/$/, "");
const SKIP_FRONTEND = args["skip-frontend"] === "true";

const ACCOUNTS = [
  { role: "STUDENT", email: "student@hostelconnect.edu", password: "Student@123" },
  { role: "WARDEN", email: "warden@hostelconnect.edu", password: "Warden@123" },
  { role: "STAFF", email: "security@hostelconnect.edu", password: "Staff@123" },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function hit(endpointLabel, url, options = {}) {
  const start = performance.now();
  try {
    const res = await fetch(url, options);
    await res.arrayBuffer();
    const ms = performance.now() - start;
    return { endpoint: endpointLabel, ok: res.ok, status: res.status, ms };
  } catch (err) {
    return {
      endpoint: endpointLabel,
      ok: false,
      status: 0,
      ms: performance.now() - start,
      error: err?.message || "Network error",
    };
  }
}

async function simulateUser(userIndex) {
  if (RAMP_MS > 0) {
    const delay = Math.floor((userIndex / USERS) * RAMP_MS);
    if (delay > 0) await sleep(delay);
  }

  const results = [];
  if (!SKIP_FRONTEND) {
    results.push(await hit("GET / (Frontend)", `${FRONTEND}/`));
  }

  results.push(await hit("GET /api/hostels", `${API}/hostels`));
  results.push(await hit("GET /api/categories", `${API}/categories`));

  const acct = ACCOUNTS[userIndex % ACCOUNTS.length];
  const loginStart = performance.now();
  let token = "";
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: acct.email, password: acct.password }),
    });
    const payload = res.ok ? await res.json() : null;
    results.push({
      endpoint: "POST /api/auth/login",
      ok: res.ok && Boolean(payload?.token),
      status: res.status,
      ms: performance.now() - loginStart,
    });
    token = payload?.token || "";
  } catch (err) {
    results.push({
      endpoint: "POST /api/auth/login",
      ok: false,
      status: 0,
      ms: performance.now() - loginStart,
      error: err?.message || "Login network error",
    });
  }

  if (token) {
    const headers = { Authorization: `Bearer ${token}` };
    const calls = [
      hit("GET /api/dashboard/summary", `${API}/dashboard/summary`, { headers }),
      hit("GET /api/complaints", `${API}/complaints`, { headers }),
      hit("GET /api/notifications", `${API}/notifications`, { headers }),
      hit("GET /api/announcements", `${API}/announcements`, { headers }),
    ];

    if (acct.role === "STUDENT" || acct.role === "WARDEN") {
      calls.push(hit("GET /api/leave-applications", `${API}/leave-applications`, { headers }));
      calls.push(hit("GET /api/vehicle-requests", `${API}/vehicle-requests`, { headers }));
    } else if (acct.role === "STAFF") {
      calls.push(hit("GET /api/leave-applications/verify-pass", `${API}/leave-applications/verify-pass?code=HC-LP-TEST`, { headers }));
    }

    results.push(...(await Promise.all(calls)));
  }

  return results;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[idx];
}

console.log(`Starting HostelConnect load test: ${USERS} concurrent users (ramp ${RAMP_MS} ms)...`);
console.log(`Frontend: ${SKIP_FRONTEND ? "skipped" : FRONTEND} | API: ${API}`);

const suiteStart = performance.now();
const settled = await Promise.all(Array.from({ length: USERS }, (_, i) => simulateUser(i)));
const all = settled.flat();
const totalSec = (performance.now() - suiteStart) / 1000;

const passed = all.filter((r) => r.ok);
const failed = all.filter((r) => !r.ok);
const allMs = all.map((r) => r.ms).sort((a, b) => a - b);

const byEndpoint = {};
for (const r of all) {
  if (!byEndpoint[r.endpoint]) byEndpoint[r.endpoint] = [];
  byEndpoint[r.endpoint].push(r);
}

console.log("\n=== Per-Endpoint Breakdown ===");
for (const [endpoint, items] of Object.entries(byEndpoint)) {
  const times = items.map((x) => x.ms).sort((a, b) => a - b);
  const okCount = items.filter((x) => x.ok).length;
  const failCount = items.length - okCount;
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const p95 = percentile(times, 0.95);
  console.log(
    `${endpoint.padEnd(38)} | total=${String(items.length).padStart(4)} | ok=${String(okCount).padStart(4)} | fail=${String(failCount).padStart(3)} | avg=${avg.toFixed(1).padStart(6)}ms | p95=${p95.toFixed(1).padStart(6)}ms | max=${times[times.length - 1].toFixed(1).padStart(6)}ms`
  );
}

const avgAll = allMs.length ? allMs.reduce((a, b) => a + b, 0) / allMs.length : 0;
console.log("\n=== Summary ===");
console.log(
  JSON.stringify(
    {
      concurrentUsers: USERS,
      totalRequests: all.length,
      passed: passed.length,
      failed: failed.length,
      successRate: `${((passed.length / Math.max(all.length, 1)) * 100).toFixed(2)}%`,
      totalDurationSeconds: Number(totalSec.toFixed(2)),
      throughputReqPerSec: Number((all.length / Math.max(totalSec, 0.001)).toFixed(1)),
      avgResponseMs: Number(avgAll.toFixed(1)),
      p95ResponseMs: Number(percentile(allMs, 0.95).toFixed(1)),
      maxResponseMs: Number((allMs[allMs.length - 1] || 0).toFixed(1)),
      sampleErrors: failed.slice(0, 5),
    },
    null,
    2
  )
);

if (failed.length > 0) {
  process.exitCode = 1;
}
