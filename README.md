# Dipika Bhajipale — Portfolio

Personal portfolio for Dipika Prakash Bhajipale, a Java developer and Computer Science student. The site is built with HTML, CSS, and vanilla JavaScript; no build step is required.

## Live portfolio

Visit the deployed portfolio: [dipikabhajipale.vercel.app](https://dipikabhajipale.vercel.app)

## Connect

- [LinkedIn](https://www.linkedin.com/in/dipika-bhajipale/)
- [GitHub](https://github.com/dipikabhajipale1012-creator)
- Email: [dipikabhajipale1012@gmail.com](mailto:dipikabhajipale1012@gmail.com)
- [Download Dipika's résumé](assets/Dipika-Bhajipale-Resume.pdf)

## Highlights

- B.Tech student in Computer Science, with graduation expected in June 2027.
- Building skills in Java, JavaScript, TypeScript, React, MySQL, and web development.
- Portfolio projects include finance, student companion, and PG-finder concepts, plus Java mini-projects completed through the MKCL KLiC Java program.

## Run locally

From the repository root, start a local static server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Internet access is needed for the CDN-hosted libraries, fonts, and footer video.

## Repository structure

- `index.html` — portfolio content and page structure
- `styles.css` — styling and responsive layout
- `script.js` — navigation and scroll animations
- `sculpture.js` — Three.js hero sculpture
- `assets/Dipika-Bhajipale-Resume.pdf` — downloadable résumé
- `assets/favicon.svg` — site favicon
- `assets/particles-data.js` — 3D particle data loaded by the portfolio

The page already references the favicon and particle data from `assets/`, and the résumé download points there too. Keep those three files at the listed paths so these links work.

## Features

- Animated 3D particle sculpture with a fallback for browsers without WebGL.
- GSAP scroll animations, with a simpler reveal-on-scroll fallback if the CDN is unavailable.
- Reduced-motion support.
