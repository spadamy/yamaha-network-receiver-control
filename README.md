# Yamaha Network Receiver Control

Lightweight, zero-dependency Windows desktop controller for **all network-controllable Yamaha AV receivers, stereo amps, soundbars, and MusicCast speakers** (~2009 to present).

### Supported Yamaha Protocols (Auto-Detected)
| Generation | Protocol | Supported Models |
| --- | --- | --- |
| **2015 – present** | **MusicCast YXC (HTTP JSON)** | `RX-V4A/V6A`, `RX-V*81/*83/*85`, `RX-A*A` / `RX-A*50–*80` Aventage, `R-N602/803/600A/800A/1000A/2000A`, `WXC-50`, `WXA-50`, `YSP-*`, `MusicCast 20/50` |
| **2010 – 2015** | **Legacy HTTP XML** (`/YamahaRemoteControl/ctrl`) | `RX-V473–777`, `RX-A710–3040` Aventage, `RX-S600`, `R-N500`, `CX-A5000`, `HTR-*` |
| **2009 – 2012** | **YNCA Plain-Text** (`TCP:50000`) | `RX-V671`, `RX-V867`, `RX-V1067/2067/3067`, `RX-A1000/2000/3000` |

- **Cozy Hi-Fi Yamaha faceplate aesthetic** — sharp machined geometry, subtle dark wood backdrop, smoked frosted glass, flat tactile buttons, VU green-to-red volume bar, and crisp inline SVG source icons.
- **Multi-Zone Support** — switch between `MAIN`, `ZONE 2`, `ZONE 3`, and `ZONE 4` in Settings, with automatic handling of both dB (`-80.5..+16.5 dB`) and numeric (`0..60` / `0..100`) volume scales.
- **Zero external npm dependencies** — pure Node.js backend (`drivers/musiccast.js`, `drivers/xml.js`, `drivers/ynca.js`) + vanilla HTML/CSS/JS frontend + lightweight native Windows tray launcher (`YamahaControl.exe`).
- **Privacy & security first** — binds to `127.0.0.1` by default, blocks VPN subnets, enforces CSRF session tokens & `Host`/`Origin` checks, prevents SSRF, includes Anti-Blast volume jump confirmation, rate limiting, atomic file writes, and an in-app audit log.

---

## Features

- **Full Receiver Control**: Power (`ON`/`STANDBY`), Master Volume (dB + configurable safe max limit + Anti-Blast jump confirmation), Mute, Inputs (with dynamic custom labels read from the receiver), 20 DSP Sound Programs, Pure Direct, Compressed Music Enhancer, Extra Bass, Adaptive DRC, Tone Control (`Bass`, `Treble`, `Subwoofer`, `Dialogue Level`), Sleep Timer, and Net/USB Playback controls with album art.
- **Custom Scene Creator + Hardware `SCENE 1–4`**: Build unlimited one-click scenes (`scenes.json`), capture the receiver's current state into a new scene (read-only), or recall hardware `SCENE 1–4`.
- **12 Languages**: Polish (`PL`), English (`EN`), Russian (`RU`), Ukrainian (`UK`), German (`DE`), French (`FR`), Spanish (`ES`), Portuguese (`PT`), Simplified Chinese (`ZH-CN`), Traditional Chinese / Taiwan (`ZH-TW`), Japanese (`JA`), and Hindi (`HI`).
- **5 Built-in Themes + Full Customization**: Independent color pickers for active buttons, STOP/MUTE, button base, text, background wood style/grain/color, glass opacity, blur, and border visibility.
- **Flexible Window Modes**: First-run window size prompt — defaults to **Phone size (`430 × 840`)**, with options for **Fullscreen (F11)**, **Maximized**, or **Custom pixel dimensions** (changeable anytime in Settings).
- **Automatic LAN Discovery (SSDP)**: Finds your Yamaha MusicCast receiver automatically on startup with no manual IP editing required.

---

## Requirements

- **Windows 10 / 11**
- **Node.js 18+** (`node` in `PATH`)
- A **Yamaha MusicCast** AV receiver connected to the same local network

---

## Quick Start

1. Download or clone this repository.
2. Double-click **`YamahaControl.exe`** (or run `npm start` and open `http://127.0.0.1:3842`).
3. On first launch, choose your preferred window size (*Phone `430 × 840`*, *Fullscreen*, *Maximized*, or *Custom*).
4. The app automatically discovers your Yamaha receiver via SSDP. If it isn't found automatically, open **SETUP** and enter your receiver's local IP address (or click **Discover on LAN**).

### Tray Icon (`YamahaControl.exe`)
- **Double-click**: Reopen the app window.
- **Right-click**: Open window, open in default browser, open folder, or **Exit & stop server**.

### Keyboard Shortcuts (inside the app window)
- `↑` / `↓` — Volume `+1 dB` / `-1 dB`
- `M` — Mute / Unmute
- `Space` — Play / Pause

---

## Building `YamahaControl.exe` from Source

No Visual Studio or external SDK is required — `build.bat` uses the built-in Windows .NET Framework `csc.exe` compiler:

```bat
build.bat
```

This compiles `launcher\YamahaControl.cs` with `app.ico` into `YamahaControl.exe`.

---

## Security & Privacy

- **Localhost-only by default**: Listens on `127.0.0.1:3842`. Optional Wi-Fi phone access can be enabled in **SETUP** (restricted strictly to your active physical LAN `/24` subnet; VPN interfaces are blocked).
- **CSRF & DNS-Rebinding Protection**: All `POST` and `DELETE` endpoints require an ephemeral per-boot `X-Yamaha-Token` header and valid `Host` / `Origin` headers.
- **Anti-SSRF**: Receiver IP is restricted to private RFC1918 LAN ranges, and album art proxying is restricted strictly to `/YamahaRemoteControl/...`.
- **Anti-Blast Protection**: Sudden volume jumps larger than the configured threshold (default `+10.0 dB`) require explicit confirmation.
- **Safe Persistence**: Local config (`config.json`) is git-ignored so your receiver IP and personal preferences are never committed.

---

## Polska skrócona instrukcja

1. Upewnij się, że masz zainstalowany **Node.js** i amplituner Yamaha MusicCast w tej samej sieci LAN/Wi-Fi.
2. Uruchom **`YamahaControl.exe`** — przy pierwszym starcie wybierz rozmiar okna (domyślnie rozmiar telefonu `430 × 840`, pełny ekran lub własny).
3. Amplituner zostanie wykryty automatycznie przez SSDP. Jeśli nie — otwórz **USTAWIENIA** i kliknij **Wykryj w sieci** lub wpisz jego lokalne IP.
4. Aby zamknąć aplikację i serwer w tle, kliknij prawym na ikonę w zasobniku obok zegara → **Zakończ i zatrzymaj serwer**.

---

## Legal, Trademarks & SmartScreen

- **Unofficial Project Disclaimer:** This is an independent, unofficial open-source project and is **not** affiliated with, endorsed by, or sponsored by Yamaha Corporation. All product names, logos, and brands (including *Yamaha*, *MusicCast*, *Aventage*, *Spotify*, *AirPlay*, *Bluetooth*) are property of their respective owners and are used strictly to describe compatibility.
- **No Warranty:** Provided "AS IS" under the [MIT License](LICENSE) — use at your own risk (especially regarding speaker volume levels).
- **Privacy:** Runs 100% locally on your network with zero telemetry, analytics, or external servers.
- **Windows SmartScreen:** Because `YamahaControl.exe` is an unsigned free open-source binary, Windows SmartScreen may display an *"Unknown publisher"* warning on first run. You can verify the release checksums in `SHA256SUMS.txt` or build `YamahaControl.exe` yourself from `launcher/YamahaControl.cs` using `build.bat`.

---

## License

MIT — see [LICENSE](LICENSE).
