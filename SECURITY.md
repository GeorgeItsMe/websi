# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Use **Report a vulnerability** on the repository's [Security tab](https://github.com/GeorgeItsMe/websi/security/advisories/new). If that button is not available, open an issue that says only "security report, please contact me", without details, and the maintainer will reach out privately.

Include what is affected, how to reproduce it and what an attacker could do. You will get an answer as soon as the maintainer can look at it; this is a volunteer project without a guaranteed response time.

## What is in scope

websi runs on your own computer. The parts most worth attention:

- **The local server** (`pipeline/server.mjs`). It listens on `127.0.0.1` only and rejects requests whose origin is another web page. A way for a website you visit to reach the API is a vulnerability.
- **Keys.** They are stored in `.env` in the project folder and must never be sent to the browser or written to logs.
- **Built sites.** They are served from a separate port so that their scripts, including ones written by the edit agent, cannot call the app's API. A way out of that isolation is a vulnerability.
- **The edit agent.** Its tools may change only the folder of the site being edited.

## What websi stores

- `.env`: the keys and settings you entered.
- `pipeline/data/`: collected businesses, built sites, chat history with the edit agent.
- `pipeline/.chrome-profile/`: the profile of the Chrome window used for collecting, including cookies of the map services.

All three are ignored by git. Do not share these folders, and do not commit them.

## Supported versions

Only the latest version on `main` receives fixes.
