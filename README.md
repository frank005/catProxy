# Cat Cloud Proxy

A modern web-based Agora RTC demo focused on cloud proxy, with a **Simple mode** for quick joins and optional media encryption + local token generation.

## Modes

- **Simple (default):** App ID, Token, Channel Name, User ID, optional App Certificate, Join/Leave, mute controls, and opt-in encryption and screenshot upload.
- **Advanced:** Devices, profiles, cloud proxy, geo-fence, virtual background, AINS, beauty, watermark, dual stream, SVC, and charts.

## Optional App Certificate / tokens

Paste an App Certificate and click **Generate Token** (or leave Token empty and Join — it auto-generates). Tokens are built client-side with AccessToken2 (wildcard UID `0` so host + audience loopback both work). Credentials can be remembered in `localStorage` for this browser only — for **dev/testing**, not production secret storage.

## Optional encryption

Encryption is **off by default**. Check **Enable encryption** to reveal mode / secret / salt fields (ported from the octopiencryption demo). Config is applied with `setEncryptionConfig` on both clients before join and cleared on leave.

## Optional screenshot upload

Screenshot upload is **off by default** and can be turned on before joining. Check **Enable screenshot upload** to set the interval (minimum 1000 ms), optional cloud-storage prefix, and optional extra info. After the host joins and publishes video, and the audience loopback client has joined, the demo calls `enableContentInspect` on the host only with `inspectType: ["supervise"]`. The audience client does not publish, so it is not inspected. The Agora project must have Video Screenshot Upload enabled. Leaving the channel calls `disableContentInspect` on the host.

## Features

- Simple / Advanced UI toggle
- Optional client-side RTC token generation
- Optional media encryption (AES-GCM / GCM2 / XTS / ECB / SM4)
- Optional local screenshot upload (`enableContentInspect`)
- Cloud proxy (UDP/TCP)
- Geo-fencing
- Virtual background, AINS, beauty, watermark
- Dual stream + real-time charts (Advanced)
- Responsive layout

## Prerequisites

- Modern browser with WebRTC (HTTPS or localhost for token crypto)
- Agora App ID (and App Certificate if the project requires tokens)
- Microphone and camera (optional)

## Usage

1. Open `index.html` (or serve the folder).
2. In Simple mode, enter App ID + channel name.
3. Optionally enter a token, or an App Certificate to generate one.
4. Optionally enable encryption and generate a key/salt.
5. Optionally enable screenshot upload before joining.
6. Click **Join Channel**.
7. Switch to **Advanced** for proxy, devices, effects, and charts.

## Secret SVC controls

Triple-click the logo to open SVC settings (enable before join).

## Dependencies

- AgoraRTC SDK
- Google Charts
- Agora Virtual Background / AI Denoiser / Beauty / Watermark extensions
- Local token libs: `js/pako.min.js`, `js/AccessToken2.js`, `js/RtcTokenBuilder2.js`

## License

MIT
