# Theatre Layout Engine: Architecture & Migration Guide

This document explains the core logic of the `Theatre` canvas and its layout construction engines:
- Desktop 2D Canvas Engine: [`src/features/theatre/engine/clusterBuilder.ts`](../src/features/theatre/engine/clusterBuilder.ts)
- Mobile 2-Column Cluster Engine: [`src/features/theatre/engine/mobileClusterBuilder.ts`](../src/features/theatre/engine/mobileClusterBuilder.ts)

When migrating layout construction logic to the backend, the backend should ideally assume the responsibility of classifying media, selecting clusters, and passing down pre-calculated clusters (`Cluster[]`) to the frontend for simple mapping and rendering. 

## 1. The Core Concepts

The infinite grid is based on a **Cluster** system.
- A **Cluster** is a predefined grid template (`12` columns wide, `9` rows high on canvas, or `16x8` on flow grids).
- The frontend renders an infinite 2D canvas by tiling these clusters infinitely. Currently, it loops over an array of pre-built clusters (`clusterPool`).
- Each Cluster has predefined **Slots**. A **Slot** has an `x, y` coordinate and `w, h` dimensions.

## 2. Classification Phase (`classify()`)

Before any layout construction begins, incoming `TheatreItem` entries are sorted into a `Bucket` object strictly by work type (`isRecommendationWork`, `isStoryboardWork`, `isPosterWork`, else `edits`):

```ts
type Bucket = {
  edits: TheatreItem[];
  poster: TheatreItem[];
  storyboard: TheatreItem[];
  recommendation: TheatreItem[];
};
```

## 3. The Cluster Templates

The engine uses four main templates (defined in `CLUSTER_TEMPLATES`), each serving a distinct rhythm/mood:

1. **Template A (Hero/IMAX):** Designed for huge cinematic shots. Features a massive 12x6 `IMAX` slot with two `WIDE` slots underneath.
2. **Template B (Mixed Standard):** A highly modular mix of `WIDE`, `VERTICAL`, and `SQUARE` slots. Good for standard media consumption.
3. **Template C (Vertical-Heavy):** Favors `VERTICAL` slots up top and right, with `SQUARE` slots scattered throughout. Excellent for TikTok/Reel styled edits.
4. **Template D (Poster-Heavy):** Composed almost entirely of strict `VERTICAL` bounds, designed to stack posters perfectly similar to a movie display.

## 4. The Selection Algorithm (`chooseCluster`)

The engine decides which template to use deterministically using a seeded PRNG (`createPRNG(getSeedFromItems(items))`) and current bucket counts:

1. **Flow Mode (`mode === 'flow'`):** Rotates/selects from 16×8 flow templates `F`, `G`, `H`, `I`, `J` (choosing `G` when `bucket.edits.length > 0` or `F`/`H`/`I`/`J` by bucket state).
2. **Canvas Mode (`mode === 'canvas'`):**
   - **Hero Priority:** On the first cluster, if `bucket.edits.length > 0`, return **Template A**.
   - **Poster Blocks:** If `bucket.poster.length > 4`, 50% chance to return **Template D**.
   - **IMAX Density Control:** Tracks `imaxWindowSum < 2` to avoid consecutive IMAX-heavy clusters; if `bucket.edits.length > 0`, 35% chance to return **Template A**.
   - **Vertical Bias:** If `bucket.poster.length + bucket.storyboard.length >= 2`, or by PRNG roll, return **Template C**.
   - **Fallback:** Return **Template B**.

## 5. The Fill Algorithm (`fillCluster` & `buildAdaptivePartialCluster`)

Once a template is chosen, `fillCluster()` assigns items from the buckets into template `slots` in **2 passes**:

- **Pass 1 (Primary Slot Match):** `IMAX` and `WIDE` slots pull from `edits` (or fallback to `recommendation`/`poster`/`storyboard`); `VERTICAL` slots pull from `poster` (or `storyboard`); `SQUARE` slots pull from `storyboard`/`recommendation`/`edits`.
- **Pass 2 (Backfill):** Any remaining empty slots pull from whatever items remain across `edits`, `poster`, `storyboard`, and `recommendation` (no dummy fallback nodes are generated).
- **Small Feeds (`1–5` items):** `buildAdaptivePartialCluster()` builds a partial cluster directly when fewer than 6 items remain.

## 6. Migration Summary

To move this to the backend:
1. The backend implements the categorization and cluster generation logic.
2. An endpoint (e.g. `GET /theatre`) returns the feed items or pre-built `Cluster[]`.
3. The frontend `UnifiedTheatre` / `DesktopCanvas` receives this `Cluster[]` and simply applies the `clusterData.slots` to its CSS grid logic.
4. Optionally, the frontend's procedural coordinates `(x * 31 + y * 17)` that loop the array to simulate infinity can be kept client-side if a small set of clusters is sent, or the backend can implement standard pagination.

## Related Documentation
- [Layouts Codemap](./CODEMAPS/layouts.md)
- [Design Tokens](../DESIGN.md)
- [Project Architecture Codemap](./CODEMAPS/architecture.md)
