# The Italian hub — Scan &amp; Order

Fast "scan, tap, order in 5 seconds" ordering app for **the italian hub** (Veg &amp; Non-Veg),
Rurka Kalan, Near Sandhu Palace, Jalandhar · 📞 83607-70566.

- **`/`** — customer ordering page (search, categories, cart, checkout, token + live tracker)
- **`/staff`** — PIN-protected staff &amp; owner panel (live orders, menu/stock/price manager, shop open/close, settings)

Built with React + Vite. The data layer works **offline first** (instant menu from cache,
friendly fallback instead of a blank screen) and uses **Supabase Realtime + a 5s polling
fallback** for live multi-device sync.

---

## 1. Run locally (works instantly, no account needed)

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the printed URL (e.g. `http://localhost:5173`).

Without Supabase keys the app runs in **offline mode**: the full menu is bundled, orders are
stored on the device and sync across tabs of the same browser (BroadcastChannel). Great for
demoing. The staff panel will show an "Offline mode" banner and the default PIN hint.

**Staff panel:** open `/staff`, default PIN **1234**.

To test the full flow on one device: place an order on `/`, then open `/staff` in another tab —
the order appears with a bell chime (tap **Enable Sound** first).

---

## 2. Enable Supabase (live, multi-device)

1. Create a project at <https://supabase.com>.
2. **SQL Editor → New query** → paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   This creates `menu_items`, `orders` (daily auto-incrementing `token_number`), and
   `store_settings`, plus RLS policies and Realtime.
3. Copy the config into `.env`:

   ```bash
   cp .env.example .env
   ```

   From **Project Settings → API** fill in:

   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...      # server-side only, used by the seed script
   ```

4. Seed the complete menu + settings:

   ```bash
   npm run seed
   ```

5. Restart `npm run dev`. The staff panel banner disappears once Supabase is connected.

The app also **auto-seeds** the menu on first load if the `menu_items` table is empty, so step 4
is a convenience, not a hard requirement.

---

## 3. Deploy

```bash
npm run build      # outputs to dist/
```

`dist/` is a static bundle. Host it anywhere:

- **Netlify / Vercel** — build command `npm run build`, publish directory `dist`.
  (`public/_redirects` already handles SPA routing for Netlify; on Vercel add a rewrite of
  `/(.*)` → `/index.html`.)
- **Any static host / CDN** — upload `dist/`. Put `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` in the host's environment variables before building.

Then generate one QR code pointing at your deployed URL and place it on the tables.

---

## 4. Owner quick reference

| What | Where |
| --- | --- |
| Turn ordering on/off | `/staff` → Menu &amp; Shop Manager → **Shop Open/Closed** |
| Mark item out of stock / change price / add item | `/staff` → Menu &amp; Shop Manager |
| Change staff PIN or UPI ID | `/staff` → Menu &amp; Shop Manager → Settings |
| Payment modes | **Pay at Counter** (Cash/UPI) or **Pay Now via UPI App** (opens the UPI deep link) |

Limits: max **20 items** or **₹2,500** per order, with a **60-second** cooldown between orders
(bulk/party orders → counter). Orders show **Token #**, Eat Here / Pack, and a payment badge
(`PAY AT COUNTER` / `UPI APP PAY – CHECK SOUNDBOX`).

---

## Notes

- The anon key is used by both pages (permissive RLS by design for a single-restaurant kiosk).
  The PIN gate is a convenience boundary, not hard security. To harden later, move menu/settings
  writes behind Supabase Auth or an Edge Function.
- All network calls degrade gracefully: menu falls back to cache/seed, orders fall back to local
  storage, and any React error shows a friendly "call 83607-70566" screen instead of a blank page.
