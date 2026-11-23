# Theatre Layouts Codemap

**Last Updated:** November 2026  
**Key Files:** 
- [`clusterBuilder.ts`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/engine/clusterBuilder.ts) (Desktop 2D Cluster Engine)
- [`mobileClusterBuilder.ts`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/engine/mobileClusterBuilder.ts) (Mobile Responsive Engine)
- [`TheatrePage.tsx`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/TheatrePage.tsx) (Global Infinite Canvas)
- [`ContextualTheatrePage.tsx`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/ContextualTheatrePage.tsx) (Contextual Scoped Feeds)
- [`StaticDesktopCluster.tsx`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/components/desktop/StaticDesktopCluster.tsx) (Desktop Grid Renderer)
- [`MobileClusterView.tsx`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/components/mobile/MobileClusterView.tsx) (Mobile Single-Column Stream)

## Architecture Overview

The FrameHouse layout system is a **Deterministic Cluster Engine**. It handles data flow from raw items to cinematic grids through a pipeline that ensures visual variety without randomness.

```text
[ Data Flow Pipeline ]

   Raw Items         classify()         Buckets          buildClusters()
 +-----------+     +------------+    +-----------+      +----------------+
 | works/feed| --> | Logic Gate | -->| imax,wide | ---> | Choose Template|
 +-----------+     +------------+    | vertical  |      | Fill Slots     |
                                     | posters   |      +--------+-------+
                                     +-----------+               |
                                                                 v
   Render UI       StaticCluster       Cluster[]         Final Selection
 +-----------+     +------------+    +-----------+      +----------------+
 | Cinematic | <---| React Grid | <---|  A - J    | <--- | (Canvas/Flow)  |
 |   Feed    |     +------------+    +-----------+      +----------------+
 +-----------+
```

## 1. Desktop Cluster Engine

### Flow Mode (Home & Contextual Feeds)
Used for vertical scroll sections in The Hall and Contextual Theatre views. Focuses on high-density, asymmetric variety using 16x8 grids.

| Template | Type | Layout Ratio | Description |
| :--- | :--- | :--- | :--- |
| **Template F** | Vertical Anchor | 16×8 | Large vertical slot on the left, flanked by a 2x3 square grid. |
| **Template G** | IMAX Spotlight | 16×8 | Massive IMAX center slot with square fragments on the corners. |
| **Template H** | Wide Zig-Zag | 16×8 | Two wide slots in a diagonal pattern, balanced by square shards. |
| **Template I** | Anchor Wide | 16×8 | Vertical pillar with wide horizontal emphasis. |
| **Template J** | Quad Grid | 16×8 | Pure high-density square grid (the "Archive" look). |

### Canvas Mode (Theatre)
Standard 12x9 units used in the full Theatre Canvas for infinite 2D exploration (Templates A-D).

## 2. Mobile Cinematic Stack

To maintain visual focus on mobile devices and conserve GPU performance, the layout avoids complex 2D spatial panning in favor of a **Strict Single-Column Stream**.

- **Width**: `100%` viewport width.
- **Rhythm**: One work per row (Poster, Edit, or Script).
- **Aspect Ratio**: Naturally preserved (no cropping or stretching).

## 3. The Native Interaction Model

We use a decentralized "Native" click model where the component itself is responsible for identifying its intent.

```text
[ Interaction Flow ]

 USER CLICK
    |
    v
 Component (Source of Truth)
    |
    +---- [Original Card] ----> Navigate to /originals/:id
    |
    +---- [Work Card] --------> Signal onSelect(item)
                                    |
                                    v
                                 Page Handler
                                    |
                                    +--- [Edit]   ---> Open QuickView / Work Page (/works/:id)
                                    +--- [Poster] ---> Open WorkModal / Work Page (/works/:id)
                                    +--- [Script] ---> Open WorkModal / Work Page (/works/:id)
```

## Related Documentation
- [Theatre Layout Engine (Backend Guide)](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/theatre-layout-engine.md)
- [Design Tokens & Theme](file:///Users/karthikeya/Documents/Framehouse/Aera/DESIGN.md)
- [Project Architecture Codemap](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/CODEMAPS/architecture.md)
