# Danuk Biyanwila, portfolio

A static website. No build step: upload the whole folder to Vercel, Netlify or GitHub Pages.
To see it on a computer, run `npx serve` in this folder (opening index.html directly will not load the 3D).

- `index.html`: the page text
- `js/data.js`: projects and skills
- `js/wall.js`: the hero. A 3D tile wall lit teal and red, with the portrait (`img/danuk-hero.webp`) in front of it. `img/danuk-hero-relief.png` holds its depth (red channel) and soft outline for the shadows (green channel)
- `js/devices.js`: the 3D laptops and phones
- `js/blocks.js`: the 3D blocks in "Tools I build with"; logos are in `img/tools`
- `js/game.js`: TrafficRacing2, playable in the browser (road, bike and car artwork from the Android project)
- `style.css`: brand colours (ink #0c0c0b, paper #f6f3ec, red #ff4226) and layout

`js/three.min.js` is three.js 0.187.0 (MIT) and `js/cannon.min.js` is cannon-es 0.20.0 (MIT). Logo files come from Devicon (MIT) and Simple Icons (CC0); the logos are trademarks of their owners. Text is set in SF Pro on Apple devices and in Inter (SIL OFL) elsewhere.

## Hosting

Live address: https://sashiranka-live.github.io/Danuk-portfolio/

GitHub Pages serves the site straight from the `main` branch, root folder (Settings, Pages, "Deploy from a branch"). Every push to `main` puts the new version live in a minute or two. Keep the empty `.nojekyll` file.
