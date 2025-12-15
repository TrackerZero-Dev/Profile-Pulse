# Profile Pulse - Technical Roadmap & Architecture Strategy

## 1. Technology Stack Selection

### Frontend: **React** (Recommended)
*   **Why:** React is significantly better suited for this specific project than Angular.
    *   **Component Ecosystem:** "Wrapped" generations and "Badge" creations rely heavily on rendering UI to images. React has a dominant ecosystem for this (e.g., `@vercel/og`, `html-to-image`).
    *   **No Auth Required:** The app will function entirely as a client-side tool or via public API proxies, reducing complexity.
    *   **Flexibility:** React is lighter for building specific interactive widgets (like the markdown editor) compared to Angular's opinionated full-framework approach.
*   **Framework:** Use **Vite** + **React** + **TypeScript**.
*   **Styling:** **Tailwind CSS** (Critical for rapidly building the "Wrapped" layouts and Badge UI).

### Hosting: **Vercel**
*   **Why:** Industry standard for React apps with excellent serverless support.
    *   **Serverless Functions:** Critical for the "Hit Counter" which needs to execute logic (IP hashing) without exposing secrets.
    *   **Edge Middleware:** Fast routing for your tools.

### Backend/Storage: **Upstash (Redis) + Supabase**
*   **Primary Storage (Hit Counter):** **Upstash Redis**.
    *   **Why:** Redis is perfect for high-velocity counters and, crucially, **TTL (Time To Live)** keys.
    *   **Privacy Logic:**
        *   Store `total_views:{username}` (Permanent Counter).
        *   Store `visitor:{username}:{ip_hash}` with a **TTL of 86400 seconds (24 hours)**.
        *   When a request comes in, check if `visitor` key exists. If no, increment `total_views` and set `visitor` key. If yes, ignore.
        *   This ensures IP data automatically purges itself, satisfying the privacy requirement.
*   **Secondary Storage (Optional):** **Supabase (PostgreSQL)**.
    *   Useful if you decide later to store permanent configurations for badges, but strictly optional given the "No Auth" requirement.

---

## 2. Project Roadmap

### Phase 1: Foundation (Week 1)
*   **Goal:** A working React app skeleton with Anilist public API integration.
*   **Tasks:**
    1.  Initialize React + Tailwind project.
    2.  Create a generic `AnilistService` using `graphql-request`.
    3.  Implement "Username Search" component (since there is no login, users must identify themselves by typing their username).

### Phase 2: The "Pulse" (Privacy-Focused Hit Counter) (Week 2)
*   **Goal:** A dynamic URL that users put in their bio to track views.
*   **Architecture:**
    *   Endpoint: `/api/pulse?user=username&style=minimal`.
    *   **Logic (Serverless Function):**
        1.  Receive request.
        2.  Hash the User IP + User Agent (Salted).
        3.  Check Redis for `visitor:{user}:{hash}`.
        4.  **If New:**
            *   `INCR total_views:{user}`
            *   `SET visitor:{user}:{hash} 1 EX 86400` (Expire in 24h).
        5.  **If Returning:** Do nothing to counter.
        6.  Fetch current count.
        7.  **Return:** An SVG image with the count.

### Phase 3: The "Markdown Studio" (Editor & Preview) (Week 3)
*   **Goal:** A safe environment to design Anilist 'About Me' sections.
*   **Change from original plan:** Since there is **No Auth**, we cannot push changes to Anilist.
*   **Features:**
    *   **Live Preview:** Split pane (Code vs Preview).
    *   **Anilist CSS Mirror:** Exact replica of Anilist's typography and spacing so the preview is accurate.
    *   **Asset Helper:** Tools to help generate the markdown for tricky things like Grid Layouts or Image Links.
    *   **Action:** "Copy to Clipboard" button for the user to paste into their profile manually.

### Phase 4: Creative Tools (Wrapped & Badges) (Weeks 4-5)
*   **Goal:** Viral marketing tools using public data.
*   **AniWrapped:**
    *   Input: Username.
    *   Process: Fetch public user lists and stats via GraphQL.
    *   Output: A downloadable infographic (React component converted to Image).
*   **Badge Creator:**
    *   Canvas-based editor.
    *   User selects stats (Minutes Watched, Chapter Count) from their public profile.
    *   App generates a static image or a dynamic link (using Vercel OG Image generation).

---

## 3. Key Library Recommendations
*   **API:** `graphql-request`.
*   **State Management:** `zustand`.
*   **Database:** `@upstash/redis` (For the counter).
*   **Markdown:** `react-markdown`, `remark-gfm`, `rehype-raw` (Anilist supports HTML tags).
*   **Image Gen:** `@vercel/og` (Satori).
