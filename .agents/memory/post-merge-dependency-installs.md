---
name: Post-merge dependency installs
description: Package firewall and runtime constraints that affect this project's automated post-merge setup.
---

The automated post-merge install must use dependency versions compatible with the configured Node.js runtime; the Replit package firewall can block older transitive package tarballs even when the project lockfile is otherwise valid.

**Why:** A clean install failed when the older Google Cloud Storage dependency resolved `fast-xml-parser` 4.x, while the newest storage release required Node 22. A Node-20-compatible storage release using the newer parser line resolved both constraints.

**How to apply:** When dependency installation fails on a firewall-blocked transitive package, update its direct parent to the newest release supported by the project's Node module before changing the post-merge hook or bypassing the firewall.