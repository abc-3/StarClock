# StarClock

StarClock is a browser-based timepiece with concentric dials for the current time and calendar. Its ephemeris panel calculates approximate longitudes for the Sun, Moon, Mercury, Venus, Mars, Jupiter, and Saturn, then animates their positions around the clock's outer circumference.

**Live site:** [StarClock on GitHub Pages](https://abc-3.github.io/StarClock/)

## Use

Open `index.html` in a modern browser. Select the star at the center of the clock to open the controls.

1. Choose a date and enter observer coordinates, or use the browser's location prompt.
2. Select **Update positions** to calculate and display the approximate positions.
3. Select **Animate positions** to see the staged movement from the clock center to the outer ring. The ring aligns the Sun's longitude with the center line; the remaining planets are positioned relative to it.
4. Select **Reset clock** to clear the ephemeris display.

The clock runs locally in the browser and does not require an API key or a server. Location access is optional.

## Approximation

The planetary model uses simplified orbital periods and eccentricities with Kepler's equation. Results are intended for visualization, not navigation, observation planning, or scientific use. They are geocentric and calculated for 12:00 UTC on the selected date; the entered coordinates are displayed for reference and do not change the calculation. The degree dial highlights the Sun's longitude to the nearest 5 degrees; exact calculated values are shown in the panel.

## Development

Run the focused ephemeris tests with:

```sh
node --test tests/ephemeris.test.mjs
```
