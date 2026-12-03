# Deploying Dead Hungry on Render

This is a static HTML5 game — no server, no build step, no database.

## Option A: render.yaml (blueprint)

`render.yaml` is already in the repo. Connect your GitHub repo to Render and it will
detect the blueprint:

1. Log in to [Render](https://dashboard.render.com).
2. Click **"New +" → "Blueprint"**.
3. Select your `yeskingbusiness-tech/fish` repo.
4. Render reads `render.yaml` and creates a **static site** service named `dead-hungry`.

## Option B: Manual "Static Site" service

If you prefer to set it up by hand:

1. Render dashboard → **"New +" → "Static Site"**.
2. Connect the `yeskingbusiness-tech/fish` GitHub repo.
3. Branch: `arena/be312f8f-fish` (or `main`).
4. **Build command:** leave blank (or enter `true`)
5. **Publish directory:** `.` (the repository root — `index.html` lives there)
6. Click **Create Static Site**.

## What gets served

- `index.html` — the game client (canvas + vanilla JS, no dependencies)
- `src/*.js` — game modules loaded as ES modules
- `GAME_DESIGN.md`, `README.md` — docs

## Notes

- The game is fully client-side; it runs entirely in the browser.
- No environment variables are required.
- On the free plan, the site spins down after inactivity and wakes on first visit.
- Custom domains can be added in the Render dashboard once the service is live.
