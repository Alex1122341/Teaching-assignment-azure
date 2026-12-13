# PAWS University Windows Service Packaging (inactive design)

> **Current release policy:** [AGENTS.md](../../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


This directory documents a future service package only. Nothing here installs a wrapper, changes the registered PAWSApi binary path, enables the service, or starts it.

## Runtime

- Entry point: `server/src/runtime/university-api.js`
- Node.js: 22.x
- Listener: `127.0.0.1:8787` by default; the runtime rejects non-loopback hosts.
- SQL uses the existing `createSwaSqlRuntime` with `msnodesqlv8`, Windows integrated authentication, encryption enabled, and `TrustServerCertificate=False`.
- Firebase token verification remains inside the existing runtime.
- Request bodies are limited to 64 KiB by default and at most 1 MiB by configuration.
- CORS uses exact origins from `PAWS_API_ALLOWED_ORIGINS`. An unset value permits no cross-origin browser requests.
- Shutdown drains HTTP connections, then closes the SQL pool.

## Future wrapper configuration

Use a reviewed Windows service wrapper alongside the deployed Node 22 runtime. Prefer an organization-approved, signed package. For the existing PAWS Beta environment only, the release owner may approve an exact unsigned upstream WinSW artifact after an independent supply-chain and operational review. This is an exception to the PAWS package-signature requirement, not an exemption from University security policy, application control, antivirus, or other host enforcement. Do not disable or bypass those controls. Reject unexpected hashes, invalid signatures, unknown sources, and unapproved versions.

### Approved Beta wrapper candidate (2026-12-03)

- Upstream: [WinSW v2.14.2](https://github.com/winsw/winsw/releases/tag/v2.14.2), asset `WinSW-x64.exe`.
- Pinned SHA-256: `77BC980A0AD882ADA588D7682AD4281FCDF4A540E6DD599E35D3A28D1F622448`.
- The upstream download matched this digest on the University host; Authenticode reported `NotSigned`. The PAWS release owner explicitly approved using the exact hash-pinned unsigned candidate instead of requiring a publisher signature. This does not establish institutional approval or completed service activation.
- Before execution, recheck the exact upstream asset and pinned digest, record Authenticode status, review available security advisories and scan the binary using existing approved host security tooling. Require independent review and loopback-only staging with all writes disabled, service identity and strict SQL TLS validation, authenticated read-only checks, bounded logging, restart and rollback verification. Do not substitute a different binary or version without renewed review.

The wrapper must run the entry point with working directory set to the repository's `server` folder, forward stop signals, capture bounded rotating logs, and use the existing virtual service identity `NT SERVICE\PAWSApi`.

Required environment values must be provisioned through the organization's machine/service secret-management process. Do not put Firebase service-account keys or any other secret in this repository or wrapper XML. The SQL endpoint contains no SQL password; authentication is the PAWSApi Windows service identity.

The SQL login handoff is separate: `C:\PAWS\Migration\Evidence\create-pawsapi-login.sql` creates only the Windows login, and `provision-paws-runtime.sql` grants the reviewed database contract after that login exists. Neither script is run by the service package.

## Current server state

ITAPPVETOPSDB01 has a PAWSApi service entry registered with `NT SERVICE\PAWSApi`, but it is disabled and stopped. Its current image path is an inert `cmd.exe /c exit 0` placeholder. Do not start or enable it, and do not configure the wrapper until SQL login provisioning, TLS activation/strict validation, and a separately reviewed service activation change are complete.
