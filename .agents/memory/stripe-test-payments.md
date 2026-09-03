---
name: Stripe test payments
description: Project-specific Stripe test-mode findings and interpretation of checkout decline messages.
---

Stripe checkout is configured with test-mode credentials. A PaymentIntent that ends in `requires_payment_method` with `generic_decline` can be an intentional Stripe test-card result rather than an integration failure; the success test method confirms the same app-shaped intent can complete.

**Why:** Stripe’s documented decline cards deliberately return card errors and may include a link to the Stripe testing documentation, which can look like an application failure.

**How to apply:** When diagnosing checkout, first verify the key mode and repeat with Stripe’s documented success test card/method. Treat a successful confirmation as evidence that the checkout wiring works, then investigate only if the user’s intended test card should have succeeded.