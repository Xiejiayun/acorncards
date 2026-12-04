# Performance measurements

## Dashboard database workload

Measured locally on Windows, Node.js 26.13.0, Prisma 6.19.3 and SQLite on 2026-12-04. The benchmark creates a separate disposable database with **20 projects, 10,000 cards and 20,000 image versions**. It warms both implementations, alternates them for seven rounds and reports their medians.

| Metric | Previous all-card query | Optimized summary query |
| --- | ---: | ---: |
| Median database work | 633.92 ms | 33.82 ms |
| Card / preview rows returned to JavaScript | 10,000 | 60 |

This run measured **18.75× faster database work** and **99.4% fewer card / preview rows**. These figures describe this synthetic local workload, not page-load time, Core Web Vitals, production latency, or a guaranteed speedup on every deck. Small libraries will have smaller absolute gains. No evidence supports a platform-wide “1000×” claim.

The dashboard now asks SQLite to compute verification counts and rank illustrated cards within each project. Only three preview paths per project leave the database. It respects an explicitly selected historical image, checks that the image belongs to the card, and falls back to the latest version. Complete deck statistics remain accurate even when most cards have no illustrations.

The comparison preserves the old all-card query shape. It additionally selects relationship and ordering columns: the unmodified query panicked in Prisma's large relation batching at this workload. Those extra fields are disclosed in the benchmark source. The optimized query avoids the nested relation batching altogether. Absolute timings vary with hardware, load and database size.

Reproduce after installing dependencies and generating the Prisma client:

```powershell
npm ci
npm run db:generate
npx tsx scripts/benchmark-dashboard.ts
```

The script creates and deletes only its own `data/tmp/dashboard-benchmark-*` directory. It does not seed or alter the configured application database.

## Export responsiveness and cache integrity

- Export navigation waits for page load plus actual font/image readiness and image decoding instead of waiting for network silence. Failed image loads surface an error rather than producing a silent incomplete card. This change has no standalone latency claim.
- PNG/PDF cache fingerprints include the resolved saved design, normalized query overrides, learning profile and IPA verification state. Editing these settings invalidates stale output; reordering equivalent query parameters does not.
- Cached files are checked for missing or truncated output before reuse.
- Real database/filesystem regression tests verify reuse and invalidation. The renderer is explicitly mocked in those tests, so they do not prove print layout or browser rendering quality.

## Remaining measurement scope

LCP, INP and CLS require browser/field measurements on a specified deployment and device. This database benchmark does not substitute for them. AI provider latency, generated image speed and network conditions are outside the measured workload.
