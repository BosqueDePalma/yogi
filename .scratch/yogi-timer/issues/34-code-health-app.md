# An app for code health on Mac and phone (maybe Flutter)

Status: needs-triage
Type: research
Blocked by: 32

**The idea:** an app of our own, maybe Flutter for macOS and mobile, that shows the code-health notices and the code_health page, and brings the notice to the phone without a third-party service. Nothing decided. Noted in the grilling session of 2026-11-29.

**What it would replace:** the launchd agent of [ticket 32](32-code-health-checks.md), which notifies only on the Mac, and only when it's on.

**Its starting point:** the log ticket 32 writes, `~/Library/Logs/yogi-timer/code_health.jsonl`, one JSON line per weekly check. The app reads that format.

## Open questions

- **How does a notice reach the phone without a push server?** On iPhone every push goes through Apple's service (APNs), and an app of our own can use it only with the **Apple Developer Program (99 USD a year)**; the free account can't. Without it, the app can only ask when opened.
- **A spare PC as the server.** The user has one. Always on, it could:
  - run the weekly check instead of the Mac, so a Mac switched off misses nothing;
  - host **ntfy** itself (open source), so notices don't go through ntfy.sh. On iPhone a self-hosted ntfy still relays a bare message id through ntfy.sh to APNs, and the phone fetches the message from the PC;
  - serve the log to the app.
  Costs: power, security updates, and reaching it from outside home (Tailscale, free for personal use, or Cloudflare Tunnel).

## Comments
