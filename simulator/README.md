# Color Blindness Simulator

Client-side accessibility utility built with HTML5 Canvas, CSS3, and vanilla JavaScript to compare images side-by-side against simulated color vision deficiency modes.

**Live Demo:** https://rishav-raj-genx.github.io/Color-Blindness-Simulator/

## Implemented Features

- **Four Color Vision Simulation Matrices:** Real-time pixel-by-pixel Canvas `ImageData` transformation for **Protanopia**, **Deuteranopia**, **Tritanopia**, and **Achromatopsia**, alongside the **Original** view.
- **Built-In Sample Test Chart & Custom Upload:** Upload any browser-supported image (`PNG`, `JPG`, `WebP`, etc.) or load the generated spectrum test chart in one click.
- **PNG Export:** Download the active simulated view as `simulated-<mode>.png`.
- **100% Client-Side:** Images stay inside the browser; no backend or network calls are required.

## Technology Stack

- **Frontend:** Vanilla HTML5 Canvas (`ImageData`), CSS3 Grid/Flexbox, JavaScript
- **Hosting:** GitHub Pages

## Getting Started

Open `index.html` directly or serve locally:

```bash
git clone https://github.com/rishav-raj-genx/Color-Blindness-Simulator.git
cd Color-Blindness-Simulator
python3 -m http.server 8080
```

## Notes

- Uses standard linear RGB approximation matrices for interactive visual inspection rather than medical diagnostics.
- Verified via `node --check script.js` and live browser checks; no automated test suite is included.

## License

Licensed under the [MIT License](LICENSE).
