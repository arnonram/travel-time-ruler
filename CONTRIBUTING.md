# Contributing to Travel Time Ruler

Bug reports, ideas and pull requests are welcome on [GitHub](https://github.com/arnonram/travel-time-ruler/issues).

When reporting a bug, please include your Foundry version, game system, and any red errors from the browser console (F12).

## Development

The module is plain JavaScript with no build step: `scripts/travel-time.mjs` is loaded by Foundry as is.

1. Clone the repo into your Foundry `Data/modules/` folder (or symlink it there). The folder must be named `travel-time-ruler`.
2. Enable the module in a test world.
3. Edit `scripts/travel-time.mjs` and reload Foundry (F5) to see your changes.

Keep `"version": "0.0.0-dev"` in `module.json`; the version is set from the release tag.

## Releasing

Push a tag like `v1.2.3`. The [release workflow](.github/workflows/release.yaml) sets the version, zips the module and publishes a GitHub release that Foundry can install and update from.
