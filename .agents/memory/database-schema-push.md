---
name: Development schema push behavior
description: Safe handling of Drizzle schema changes when the existing development database has unrelated drift.
---

When a Drizzle push is blocked by unrelated existing constraints or attempts to recreate an existing table, do not use a force flag or truncate data. Apply only the intended additive DDL safely and leave unrelated drift for a separate migration decision.

**Why:** The development database can contain historical schema drift; a broad push may prompt for data loss or fail while trying to recreate tables that already exist.

**How to apply:** Prefer the project’s normal schema workflow when it is clean. If it is not, isolate additive changes, use `IF NOT EXISTS`/non-destructive SQL for the new objects, and verify the resulting table or constraint afterward.