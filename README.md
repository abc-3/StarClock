# StarClock

A clock with date and time dials, plus an animated view of the planets.

**Live site:** [StarClock](https://abc-3.github.io/StarClock/)

## How to use it

1. Click the star at the center of the clock.
2. Choose a date. You can also add your location, or ask the browser to fill it in.
3. Select **Update positions** to see the planet estimates.
4. Select **Animate positions** to watch the planets move around the clock.
5. Select **Reset clock** to clear the display and return to today.

StarClock runs in your browser and does not need an account or API key. Location is optional and is shown for reference; it does not affect the estimates.

## About the planet positions

The positions are simplified estimates for noon UTC on the selected date. They are for illustration, not for navigation or planning astronomical observations.

## Tests

Run the ephemeris tests with:

```sh
node --test tests/ephemeris.test.mjs
```
