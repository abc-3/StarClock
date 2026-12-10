# StarClock

StarClock is an interactive astronomical timepiece based on the G-sync design. Its rotating calendar dials lead into a staged celestial visualization, placing approximate planetary positions around a zodiac ring.

**Live site:** [abc-3.github.io/StarClock](https://abc-3.github.io/StarClock/)

## Use the timepiece

1. The clock face displays the current local time and date.
2. Select **Locate & update** or the center of the clock to request your location and calculate the day's celestial positions. If location access is unavailable, the app explains the issue and uses its default coordinates.
3. Review the coordinates and ephemeris in the information panel, then select the panel to start the animation.
4. The Sun, Moon, and planets move through a staggered sequence from the center to their calculated positions. The Earth marker cycles through the available planet and zodiac labels.
5. Select the center again to return to the clock face.

The G-sync face is the default theme. The clock uses the browser's local time; location is used to align the longitude dial and is shown with the results.

## Ephemeris and accuracy

StarClock includes the approximate orbital model from the Glimpse timepiece. It estimates longitude, latitude, and distance for the Sun, Moon, Mercury, Venus, Mars, Jupiter, and Saturn, plus the Moon's True Node. It is a visualization model, not a precision ephemeris, and should not be used for navigation or scientific work.

The current model calculates geocentric positions; the observer's coordinates do not change those positions. A provider function can be passed to `getEphemeris` in [`ephemeris.mjs`](./ephemeris.mjs) to replace the approximation with a more accurate source.

## Run locally

Serve the repository root over HTTP:

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Location access requires HTTPS or localhost. The page loads jQuery and fonts from CDNs, so an internet connection is needed for those resources.

## Tests

Run the ephemeris tests with Node.js:

```bash
node --test tests/ephemeris.test.mjs
```

## Project files

| File | Purpose |
| --- | --- |
| [`index.html`](./index.html) | Timepiece interface, update flow, and animation sequence |
| [`style.css`](./style.css) | Celestial marker and interaction styles |
| [`ephemeris.mjs`](./ephemeris.mjs) | Approximate ephemeris and replaceable provider interface |
| [`tests/ephemeris.test.mjs`](./tests/ephemeris.test.mjs) | Focused ephemeris tests |

No security dashboard is included.

## License

No license is currently specified. Contact the repository owner before reusing or distributing this project.
