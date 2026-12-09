# 20-Minute Pouch Timer Web App

A mobile-friendly JavaScript countdown timer featuring an interactive ZYN-inspired can button, clockwise countdown ring, flavor color themes, and a Web Audio API alarm (no external MP3 files required).

## Files Included
- `index.html` — App structure, SVG progress ring, ZYN-style can button, and alarm modal.
- `style.css` — Mobile-first responsive styling, tactile press feedback, and flavor themes.
- `app.js` — Drift-free 20-minute countdown logic (`Date.now()` timestamp tracking) and built-in Web Audio chime + vibration alarm.

## How to Test Locally
1. Extract the `.zip` archive.
2. Open `index.html` directly in any desktop or mobile browser, **or** run a local web server from the extracted folder:
   ```bash
   python3 -m http.server 8080
   ```
   Then visit `http://localhost:8080` on your computer or phone (via your local network IP).
3. Tap **Test Alarm** at any time to verify your device volume and audio playback.
