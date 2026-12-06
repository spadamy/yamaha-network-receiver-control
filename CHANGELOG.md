# Changelog

## [1.0.0] - 2026-12-06

### Added
- **Multi-generation Yamaha network support** with automatic protocol detection:
  - MusicCast YXC HTTP JSON (`2015+` AVRs, Aventage, R-N stereo amps, soundbars, MusicCast speakers)
  - Legacy HTTP XML `/YamahaRemoteControl/ctrl` (`2010–2015` networked AVRs)
  - Legacy YNCA plain-text `TCP:50000` (`2009–2012` networked AVRs)
- **Multi-zone control** (`MAIN`, `ZONE 2`, `ZONE 3`, `ZONE 4`) and automatic handling of both dB and numeric volume scales.
- **Native Windows launcher (`YamahaControl.exe`)** with tray icon, zero console window, first-run window size selector (default phone size `430 × 840`, fullscreen, maximized, or custom dimensions), and `build.bat` source build script.
- **Cozy Hi-Fi Yamaha UI** with sharp machined edges, dark wood backdrop, frosted smoked glass, inline SVG source icons, VU green-to-red volume bar, 5 built-in themes, and independent button/background/glass customization.
- **Custom Scene Creator** (`scenes.json`) with read-only live receiver state capture + hardware `SCENE 1–4` recall.
- **12 UI languages**: PL, EN, RU, UK, DE, FR, ES, PT, ZH-CN, ZH-TW, JA, HI.
- **Security hardening**: localhost-only default bind (`127.0.0.1`), VPN subnet blocking, ephemeral CSRF token (`X-Yamaha-Token`), `Host`/`Origin` validation, anti-SSRF IP/albumart allowlists, Anti-Blast volume jump confirmation, rate limiting, atomic file writes with backup, and in-app audit log.
