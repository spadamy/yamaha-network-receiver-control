# Security Policy

## Local Network Security Model

Yamaha Network Receiver Control is designed to run strictly on your local computer:

- **Localhost by default**: The server binds to `127.0.0.1:3842` so no external device can access it unless you explicitly enable optional LAN Wi-Fi access in **SETUP**.
- **VPN isolation**: Even with LAN Wi-Fi access enabled, only devices on your active physical private LAN `/24` subnet are accepted; VPN interfaces and foreign subnets are rejected with `HTTP 403`.
- **Browser attack mitigations**: Mutating endpoints (`POST`, `DELETE`) require an ephemeral per-boot `X-Yamaha-Token` header and matching `Host` / `Origin` headers to prevent CSRF and DNS-rebinding attacks.
- **SSRF & injection defenses**: Target receiver IPs are restricted to RFC1918 private LAN addresses, album art proxying is restricted strictly to `/YamahaRemoteControl/`, and all protocol parameters are strictly validated.
- **Speaker protection**: Volume is capped at a configurable safe maximum, and sudden upward volume jumps beyond the Anti-Blast threshold require explicit confirmation.

## Reporting a Vulnerability

If you discover a security issue, please open a private security advisory on GitHub rather than posting exploit details publicly.
