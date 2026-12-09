# OLAKING Platform — Agent Instructions

**Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + Supabase**, package manager pnpm.

## Order Failure → Automatic Refund (implemented)

When an admin marks an order **failed**, the platform refunds the customer's wallet, records the transaction, emails the customer, and writes an audit entry — atomically.

### Where the code lives

| Concern | File |
|---|---|
| Order status handling (the `failed` branch) | `app/admin/orders/actions.ts` → `updateOrderStatus` |
| Refund service | `lib/wallet/refund-service.ts` |
| Failed-order email template | `lib/email/order-notifications.ts` |
| Wallet credit RPC | `database/functions/credit_wallet.sql` (Supabase RPC `credit_wallet`) |

### Behaviour rules

1. **Amount:** refund exactly `order.total_price` — never a recalculated or rounded value.
2. **Transaction record:** insert a `wallet_transactions` row with `transaction_type = 'refund'`, `order_id`, `balance_before`/`balance_after`, a description naming the failed order, and `created_by` = the admin who made the change.
3. **Payment-method independent:** refund regardless of `payment_method` (`wallet` or `bank_transfer`).
4. **Zero/negative totals:** skip the wallet credit, still update the status.
5. **Duplicate guard:** an order that was already refunded must never be refunded twice.
6. **Atomicity:** any failure rolls back the whole unit of work and reverts the order to its previous status; the admin sees a clear error.
7. **Email is best-effort:** a failed email must not block or roll back the refund — log it and continue.
8. **Audit log:** record action `ORDER_FAILED_WITH_REFUND`, entity `order`, old/new status, refund amount, and admin notes when supplied.
9. **Large amounts:** above the system limit, log a warning but still process.

### Order status values

`awaiting_payment | pending | completed | failed | awaiting_refund | refunded`

### Tests

Jest + fast-check property tests (100+ iterations per property), tagged
`**Feature: order-failure-refund, Property {number}: {text}**`, covering:

wallet-credit accuracy · refund-transaction creation/linking · balance consistency ·
audit trail · atomic rollback · payment-method independence · email delivery ·
admin-notes inclusion · email-failure resilience · admin action logging ·
error-logging completeness · duplicate-refund prevention · large-refund handling.

Unit tests cover zero/negative amounts and template rendering.
