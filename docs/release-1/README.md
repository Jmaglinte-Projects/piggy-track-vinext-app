# PiggyTrack Release 1

[Desktop dashboard](desktop.png) · [Phone dashboard](phone.png) · [Quick entry](quick.png) · [Record payment](record.png) · [Viewer balances](viewer-sales.png)

These previews use a fictional farm. The dashboard shows the sample batch before payment. The Viewer list shows it after a ₱5,000 payment.

## What needed work

The old dashboard led with a greeting and all-time investments. A raiser had to scroll past those to see the batch, then find individual sales to work out who owed money. On phones, Sales was inside the menu. Viewer screens repeated the access message and reserved space for actions no one could take. Reports used a different selector, price average and chart scale from the dashboard.

## Implementation and review order

The app uses React 19.3, vinext 1.0, Vite 8, Tailwind 4, Radix and Supabase. The root page hosts the screens. They share a workspace snapshot through the application hook, with no query-key cache. Authentication, URLs, schema, policies and dependencies are unchanged.

| Review step | Files and changes |
| --- | --- |
| 1. Financial and access rules | `domain/collections.ts`, `domain/calculations.ts`, `domain/reports.ts`, `presentation/formatters.ts` and `hooks/use-farm-date.ts` group by buyer ID, separate timing from payment state and reuse sale and expense calculations. |
| 2. Farm changes and saves | `application/piggy-track-application.ts`, `hooks/use-piggy-track.ts` and `infrastructure/repositories/supabase-piggy-track-repository.ts` recheck membership, delay farm selection until a complete read, guard submissions and retain confirmed payments and expenses if a subsequent refresh fails. |
| 3. Layout and forms | `app/globals.css`, `app/overview.css`, `components/app-shell.tsx`, `workspace-navigation.tsx`, `quick-record.tsx`, `batch-selector.tsx`, the shared dialog, calendar, icon map and `features/shared/modal.tsx` provide scoped navigation and reusable entry controls. The existing shadcn-style controls and Radix dialog handle selection, focus, sheets and forms. Native details and summary provide keyboard disclosures. The custom pig outline and horizontal category chart are farm-specific. |
| 4. Batch and collections | `components/dashboard/`, `components/expense-breakdown.tsx` and the Reports, Sales and Buyers screens show consistent amounts. Sales defaults to buyers, with search, filters, sale details and history. Buyer balances on Buyers span all batches. Filtered Sales totals only include the matching sales. |
| 5. Other screens | Batches, Pigs, Feed, Expenses, Investments and Settings remove Viewer actions, keep allowed browsing and joining, and use the updated shared styles. Quick entry opens existing editors. Weight selects an active pig and focuses the current-weight field. |
| 6. Regression coverage | `tests/collection-fixture.ts`, `tests/collections.test.ts`, `tests/purchase-costs.test.ts` and `tests/workspace-ui.test.ts` cover collection timing, permissions, stale balances, payment retries, ledger edits, weighted averages and Viewer controls. |

## Financial decisions

- The dashboard previously averaged five sale rates equally, giving ₱186.00/kg. It now uses the Reports calculation of ₱77,835 divided by 419 billable kg, or **₱185.76/kg**. It returns zero when there is no billable weight. No recorded price, weight or sale amount changes.
- The old dashboard subtracted total receipts from total sales. A credit on one sale could hide debt on another. Dashboard, Sales and Reports now sum the existing nonnegative balances for individual sales. Collected shows recorded payments. A payment belongs to the sale selected by the Owner.
- An unpaid sale is overdue only when its due date precedes the current Manila calendar date. The interface handles missing dates in older records. New sales still require a due date under the existing schema.
- The expense ledger remains the source of batch costs. Feed is a filtered expense view. Pig purchase links and superseded history retain their existing behavior. Investments remain separate. Sales less expenses includes unpaid sales and costs of active pigs.

## Verification

All 35 tests passed, including isolated PostgreSQL tests for migrations, permissions and workspace isolation. TypeScript, ESLint, Biome formatting, the production build and Git whitespace checks passed. The build reported a vinext import warning and could not statically classify the root route.

| Scenario | Observed result |
| --- | --- |
| Six pigs, five sold | The Active count opened one pig at 40 kg. An active batch with an end date displayed a review flag. |
| December 16 and 17, 2026 | Two sales were due on the 16th. On the 17th all five were overdue, grouped into ₱32,110, ₱30,525 and ₱15,200. |
| Partial payment | ₱5,000 against ₱17,100 left ₱12,100 on that sale, ₱27,110 for the buyer and ₱72,835 outstanding. Sales stayed ₱77,835. A full settlement cleared the timing warning. |
| Expense totals | ₱46,103 feed, ₱21,000 piglets, ₱1,887 vitamins and ₱420 medicine produced ₱69,410 expenses and ₱8,425 sales less expenses. ₱17,760 investments stayed outside batch results. |
| Browser checks | Headless Chrome at 360, 390, 768 and 1440 px showed no page-level overflow or clipped test amounts. Checked long names, proportional bars, keyboard navigation and disclosures, Escape focus return, quick actions, pig and buyer filters, retained payment input, double taps, a short viewport, switching roles and an empty farm. |

Browser checks used a separate test copy with local fixtures and simulated roles. No live Supabase requests or production writes were used. A reduced viewport approximates keyboard space. Physical phones, real sign-in and production latency remain unverified.

## Follow-up

1. For simultaneous submissions from separate phones, consider server-side request IDs and serialization per sale. The current payment RPC checks the balance but does not lock the sale or deduplicate requests. The UI guards rapid taps and stale balances within a session.
2. Confirm whether an end date on an active batch is planned or actual. Release 1 flags it and preserves the stored status and existing days-in-cycle rule.
3. Confirm whether dated weight history is needed. Only the current weight is available today. Test daily entry with the primary raiser on their own phone before wider rollout.
