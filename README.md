# Hotkey Hazing

A rage-bait IDE shortcut trainer with Coach Chaz. Plain HTML / CSS / JS, no build step.

## Run it locally

```sh
./serve.sh            # http://127.0.0.1:5173  (PORT=8000 ./serve.sh for another port)
```

## Host it

It's a static site: upload the project folder (everything except `serve.sh` and `.claude/`) to any static host,
e.g. drag it onto https://app.netlify.com/drop or use Cloudflare Pages / GitHub Pages.

## Layout

```
index.html          page markup
css/style.css       all styling
js/shortcuts.js     generated keymap data (VS Code, JetBrains, Sublime, VS, Vim + layouts)
js/app.js           game, Chaz, sounds, views
assets/icon.svg     favicon / logo
assets/chaz/*.svg   Chaz's faces
serve.sh            local dev server
```
