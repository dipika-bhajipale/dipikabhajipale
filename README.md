# Dipika Bhajipale — Portfolio (v2)

Static site: HTML, CSS and vanilla JS. No build step.

## Run
```
cd dipika-portfolio
python -m http.server 8000
```
Open http://localhost:8000 (needs internet for the CDN libraries and the footer video).

## What's new
- **GSAP ScrollSmoother** (gsap@3.15 from jsDelivr) for smooth scrolling, with ScrollTrigger-driven animations.
- **3D particle sculpture** in the hero (replaces the big DB logo). Recoloured to mint/blue, follows the mouse, dissolves into particles as you scroll. Points live in `assets/particles-data.js`.
- **Marquee strip** of the tech stack moving with scroll.
- **Contact + footer merged** into one closing section with the animated footer art (Heritage Grove video, recoloured to the dark theme). No Heritage links or buttons.
- **Lucide-style SVG icons** (inline sprite in `index.html`) for mail, GitHub, LinkedIn, download and arrows.
- **Readability**: larger small-text sizes and lighter greys; fonts and palette unchanged.

## Files
- `index.html` — structure and content
- `styles.css` — design (v2 block at the end)
- `script.js` — boot screen, menu, ScrollSmoother and all scroll animations
- `sculpture.js` — Three.js hero sculpture
- `assets/` — resume, favicon, particle data

## Fallbacks
- If the GSAP CDN fails, the page uses simple reveal-on-scroll.
- If WebGL or Three.js fails, the original DB monogram is shown.
- Reduced-motion users get a static page and a paused video.
