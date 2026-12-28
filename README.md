# Scout public checks

Check four public [Scout](https://quantura.studio) screens in Chrome from the command line. Each run opens clean, signed-out browser contexts at a narrow and a wide viewport. It works without an account or access to any private repository.

| Screen | What a pass demonstrates |
| --- | --- |
| [Images](https://quantura.studio/studio/images) | Open the Coast road example, decode the artwork, move its prompt into an editable draft and clear it. |
| [Video](https://quantura.studio/studio/videos) | Play Blue hour through the end with the keyboard, stage the example prompt and clear it. |
| [Device connectors](https://quantura.studio/studio/devices) | Find browser capabilities and check where the microphone and file permission links lead. |
| [Infrastructure](https://quantura.studio/studio/agents/infrastructure) | With API calls blocked, check for an editable provider search and a reachable retry control. |

Every check requires a successful public document response, the expected route, one tab and no horizontal document overflow. The two viewports are 393 × 852 in light mode and 1440 × 960 in dark mode. These are browser dimensions. Native apps and signed-in services need their own checks.

## Run locally

Use Node.js 24 and Google Chrome stable. The lockfile pins Playwright Core. The program uses your installed Chrome binary in a temporary browser profile. Your existing profile stays closed to the test.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run check
npm run check -- --width=393 --surface=images
npm run --silent check -- --json
```

The optional surface names are `images`, `videos`, `devices` and `agents/infrastructure`. The two optional widths are `393` and `1440`. Exit code 0 means all selected checks passed, 1 means a surface failed and 2 indicates a setup or command issue. The step label tells you which interaction to reproduce.

## Scope and privacy

The browser route filter allows GET requests for the four named documents and same-origin static resources. Redirects, requests to other sites, API requests and non-GET methods are blocked. Service workers are disabled. The check does not sign in, submit prompts, generate media, connect an account, grant device permissions or publish anything.

JSON reports contain the screen, width, status, step, elapsed time and counts. A blocked non-GET count includes attempts from the page that the checker refused. The tool saves no page contents, drafts, cookies, recordings or screenshots. Security review and provider uptime checks are outside this test.

## GitHub Actions

A maintainer can manually choose **Actions → Check Scout public pages → Run workflow**. The workflow uses a standard Ubuntu runner, read-only repository access and no project credentials. It has no timer, pull request trigger, deployment step or artifact upload. Use the run log to distinguish site failures from a runner or browser installation problem.
