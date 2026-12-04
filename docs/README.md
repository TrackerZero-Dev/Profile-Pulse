# Profile Pulse — Technical Documentation

Comprehensive, 100% accurate documentation of all fetched records, calculation pipelines, data structures, and algorithms currently operating in Profile Pulse.

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| **[`aniwrapped-metrics.md`](./aniwrapped-metrics.md)** | **Every calculated and derived metric** in AniWrapped (Watch Time, Days Active, Standard Deviation, Degeneracy Score & Tiers, Persona Titles, Composite Ranking, Hottest Take, First & Last, Social Metrics, Radar Geometry, and Score Distributions). |
| **[`anilist-api-fetching.md`](./anilist-api-fetching.md)** | **AniList GraphQL queries and fetching strategies** (Fast Full vs Chunked pagination, property stripping, rate-limit retries, and sessionStorage caching). |
| **[`community-diet.md`](./community-diet.md)** | **Community Media Diet aggregation & comparison** (Baseline AniList genre weights, Supabase anonymous aggregation via RPC, and SVG radar polygon math). |
| **[`pulse-hit-counter.md`](./pulse-hit-counter.md)** | **The Pulse hit counter & badge engine** (Salted SHA-256 IP hashing, 24-hour visitor auto-purge, OpenType font layout, and dynamic SVG generation). |
| **[`template-specifications.md`](./template-specifications.md)** | **All 4 AniWrapped export templates** (Dimensions, aspect ratios, responsive scaling, and high-fidelity PNG export pipeline). |

---

## Architectural Overview

```
                                [ AniList GraphQL API ]
                                           │
                        ┌──────────────────┴──────────────────┐
                        ▼                                     ▼
                USER_QUERY & LIST_QUERY                ACTIVITIES_QUERY
             (Profile, Anime, Manga Lists)           (List, Text, Messages)
                        │                                     │
                        ▼                                     ▼
                 sessionStorage                        sessionStorage
               (10-minute cache)                     (Optimized Cache)
                        │                                     │
                        └──────────────────┬──────────────────┘
                                           ▼
                            [ Web Worker: wrappedWorker.ts ]
                                  processStats() Engine
                                           │
        ┌──────────────────────────────────┼──────────────────────────────────┐
        ▼                                  ▼                                  ▼
 Core Statistics                     Content Insights                   Social Insights
 • Total Anime / Manga               • Top Masterpieces                 • Days Active (UTC)
 • Hours Watched (Minutes / 60)      • Hottest Take (User vs AL)        • Most Active Day
 • Mean Score & Std Dev              • Media Diet Radar                 • Statuses & Messages
 • Completed / Dropped / Paused      • First & Last Watched             • Biggest Fan (Weighted)
 • Degeneracy Score & Persona        • Longest & Oldest Completed
        │                                  │                                  │
        └──────────────────────────────────┼──────────────────────────────────┘
                                           ▼
                                 [ WrappedStats Object ]
                                           │
                  ┌────────────────────────┴────────────────────────┐
                  ▼                                                 ▼
        Interactive Dashboard                             4 Export Templates
    (Wrapped.tsx preview controls)                (Template 1, 2, 3, 4 with PNG export)
```

---

## Core Principles

1. **Zero Login / Privacy First**: All data is fetched publicly on-demand without storing user AniList passwords or tokens.
2. **Deterministic Calculations**: Metrics strictly follow documented math, respecting user scoring formats and official AniList baseline rules.
3. **Optimized Memory Pipeline**: Raw GraphQL responses are stripped of heavy unneeded fields before caching in `sessionStorage` and dispatching to the Web Worker.
