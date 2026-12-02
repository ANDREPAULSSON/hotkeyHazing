# Hotkey Hazing

A rage-bait IDE shortcut trainer with Coach Chaz. Plain HTML / CSS / JS, no build step.

## Run it locally

```sh
./serve.sh            # http://127.0.0.1:5173  (PORT=8000 ./serve.sh for another port)
```

## Leaderboard

Top 5 shown next to the game box (top 10 kept), sorted purely by score. Coach Chaz permanently holds 1ST with an impossible
score, and each entry shows its keymap · layout · category on a small second line. Scores are saved in each player's own browser (`localStorage`),
so it's a personal high-score table: a run only counts if it ended by 10 wrong keys (not a rage quit, not punching Chaz out),
and the player taps POST SCORE on the hazed screen. Names are auto-generated and editable. All storage goes through
`Board.list` / `Board.submit` in `js/app.js`, so a shared online board could replace them later.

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
