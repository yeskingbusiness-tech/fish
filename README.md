# Dead Hungry

A 1–4 player co-op party game where players operate a late-night diner for supernatural patrons with unique behavioral constraints.

Gameplay is structured across **three waves per shift**, during which the kitchen layout **physically rotates, swaps, or splits** between rounds.

## Design reference

See `GAME_DESIGN.md` for the full game design, based on the project reference art (title/logo, kitchen interior, supernatural customers, kitchen equipment, food/recipes, and gameplay features).

## Project structure

```
GAME_DESIGN.md   # Full game design document
src/models/      # Data models (ghosts, recipes, kitchen, orders, players)
src/game/        # Core game logic (waves, layout shifts, order tickets)
index.html       # Web-based prototype shell (placeholder)
```

## Getting started

This is a design + model scaffold. No runtime framework is committed yet — decide the engine (web/HTML5, Unity, Godot, etc.) and add it under `src/` as you prototype.
