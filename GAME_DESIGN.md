# Dead Hungry — Game Design Document

**Source:** Project reference art (title/logo, kitchen interior, supernatural customers, kitchen equipment, food/recipes, gameplay features).

---

## 1. Overview

**Dead Hungry** is a 1–4 player co-op party game. Players run a late-night diner for supernatural guests. Each shift consists of **three waves**. Between rounds, the kitchen layout **physically rotates, swaps, or splits**, forcing players to re-learn station positions and adapt their coordination on the fly.

Patrons are ghosts, each with **bizarre behavioral constraints** (unique patrons) that change how orders must be taken, prepared, and delivered. The kitchen is equipped with diner-grade stations (grills, fryers, prep tables, fridges, sinks). The menu includes classic diner food (burgers, pizza, soda, specialty drinks) plus supernatural twists.

---

## 2. Core Loop

1. **Wave start** — Kitchen layout is revealed for the round.
2. **Orders arrive** — Ghost patrons seat themselves and place tickets with constraints.
3. **Cook & serve** — Players coordinate stations to prep, cook, plate, and deliver before patience expires.
4. **Wave end** — Layout rotates/swaps/splits; unserved orders are lost or penalized.
5. **Shift end** — After wave 3, shift scores are tallied and progression unlocks.

---

## 3. Players (1–4 Co-op)

- Local co-op, 1–4 players.
- Each player controls one station/role (grill, fryer, prep, runner/expo) or shares roles freely.
- Communication and spatial awareness are the core skills — especially when the kitchen rearranges mid-shift.

---

## 4. Kitchen Layout & Wave Shifts

Three layout transformations occur between waves:

| Transformation | Effect |
|---|---|
| **Rotate** | The kitchen physically rotates; stations move to new cardinal positions. |
| **Swap** | Two halves or zones of the kitchen exchange places. |
| **Split** | The kitchen divides into separate zones; players may be temporarily isolated. |

Stations (equipment) include:
- Grill / stove
- Flat-top grill
- Deep fryer
- Prep table / cutting station
- Fridge / freezer
- Sink / wash station
- Plating counter / pass
- Soda fountain / drink station

Each wave presents a new arrangement of these stations, so memorization is punished and adaptability is rewarded.

---

## 5. Supernatural Customers (Unique Patrons)

Ghost patrons each come with **unique behavioral constraints**. Examples inspired by the reference art:

| Patron | Visual | Example Constraint |
|---|---|---|
| Ghost | Floating sheet | Passes through counters; cannot be rushed — patience drains if blocked. |
| Witch | Hat, glowing eyes | Orders must be prepared in a specific ingredient order or the dish is cursed (rejected). |
| Demon | Horns, red glow | Demands extra-spicy / burnt prep; standard cook times fail. |
| Mummy | Wraps, glowing eyes | Orders unravel over time — patience drains faster than normal. |

Each patron has:
- **Name & type** (ghost, witch, demon, mummy, etc.)
- **Visual model** (character art)
- **Behavioral constraint** (rule that modifies order handling)
- **Base patience timer**
- **Preferred recipe(s)**

---

## 6. Food / Recipes

Menu items (from reference art):
- Burger
- Soda / fountain drink
- Pizza slice
- Specialty drink (purple glowing beverage)
- Supernatural dessert / dish (glowing purple plate)

Each recipe defines:
- **Name & visual**
- **Ingredients** (ordered list)
- **Stations required** (grill, fryer, prep, drink, etc.)
- **Cook time per step**
- **Plating instructions**
- **Constraint compatibility** (which ghost patrons accept it)

---

## 7. Order Tickets

An order ticket ties a patron to a recipe with constraints:
- `patron` — the ghost who ordered
- `recipe` — what must be cooked
- `constraint` — the patron's behavioral rule active on this ticket
- `patienceRemaining` — time before the patron leaves angry
- `status` — pending / prep / cooking / ready / served / failed

---

## 8. Progression

- Complete shifts to unlock new ghost patron types, kitchen equipment, recipes, and layout transformations.
- Difficulty scales via faster patience drains, more complex constraints, and more chaotic wave shifts.

---

## 9. Data Models (see `src/models/`)

- `Ghost` — patron definition + behavioral constraint
- `Recipe` — food item + prep requirements
- `KitchenLayout` — station arrangement for a wave + transformation type
- `Station` — individual equipment piece with state
- `Order` — active ticket linking patron, recipe, constraint, patience
- `Player` — co-op player, role, position, held item
- `Shift` — 3-wave session state and scoring

---

## 10. Next Steps (Prototype)

1. Implement data models in `src/models/`.
2. Build a single-wave kitchen scene with 2–3 stations and one ghost patron.
3. Add the order-ticket flow: seat ghost → take order → cook → plate → serve.
4. Add one layout transformation (rotate) between waves.
5. Scale to 1–4 players and all three wave transformations.
