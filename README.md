# Travel Time Ruler, or Are We There Yet?

Born out of a Planescape campaign in which the players constantly nagged the GM "How long to the Civic Festhall from Whole Note Inn?" and other such silly questions

#### **Solution is simple**: 
- Drag the a token on the map, see how long it takes. You may also use the distance ruler.

   ![Travelling](screenshots/traveling.png "Travelling")

- GMs may then decided to advance the Calendar time after the token moved (only tested on D&D 5e)

   ![Advance time?](screenshots/gm-card.png "Advance time?")

- GMs may also change pace of travel and terrain/crown multiplied

   ![The widget](screenshots/travel-pace-widget.png "The Travel Time widget")

> **Recommendation**: Use a group token for the party

## Set-up the scene
The travel time shows on scenes measured in **miles** (`mi`) or **kilometres** (`km`), taken from the scene's own grid units. Scenes in other units (e.g. your `ft` battle maps) are left alone.

To switch it off for one map, open that scene, click the **Travel Pace** button (hiker icon in the token controls) and untick **Travel time on this scene**.

### Any map

1. Open the scene's configuration → **Grid** tab.
2. Keep **Grid** at `100` pixels (a larger grid size limits how far you can zoom in).
3. Set **Measurement** → Units to `mi` or `km`, and Distance to how many miles (or km) 100 pixels covers (see below).

#### How many miles are 100 pixels?

You need one thing on the map whose real length you know: a scale bar ("1 mile"), or a distance stated in the setting (e.g. "the city is 10 miles across").

1. Find its length in pixels. Easiest: temporarily set Distance `100` and Units `px` (with Grid at 100 pixels), then measure it with the ruler. The ruler now reads pixels directly. Call it `P`.
2. Its real length in miles is `L`.
3. 100 pixels = `100 × L / P` miles. That's your Distance.

Example: the Sigil map's scale bar is 1 mile long and measures ~541 pixels, so Distance = `100 × 1 / 541` ≈ `0.185`.

To check, measure the scale bar again: it should read close to its real length. If it reads `R` instead of `L`, fine-tune with Distance = `current Distance × L / R`.

## Settings

In **Configure Settings → Travel Time Ruler** (GM):

- **Speed unit**: mph or km/h, the unit of the pace speeds.
- **Fast / Normal / Slow pace speed**: your own speeds per hour. Defaults are D&D 5e (4 / 3 / 2 mph). Changing the speed unit doesn't convert them, so update the numbers too (for example: 6.5 / 5 / 3 km/h).
- **Travel pace**, **Terrain / crowd multiplier**: also quick to change from the Travel Pace button.
- **GM travel card**: turn the advance-time cards on or off.

Speeds and scene distances can be in different units: a km scene with mph speeds works.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
