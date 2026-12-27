# Relay Desk

Sort a volunteer inbox on your own device. See the words behind each suggested team, correct the match, then export the handoff.

[Open Relay Desk](https://winterlabs.srv1165436.hstgr.cloud/relay-desk/) · [Watch the 45-second film](https://winterlabs.srv1165436.hstgr.cloud/relay-desk/watch.html) · [Read the project notes](projects/relay-desk/README.md)

[![Relay Desk film poster](projects/relay-desk/poster.jpg)](https://winterlabs.srv1165436.hstgr.cloud/relay-desk/watch.html)

Built for [ForgeHacks December 2026](https://forgehacks-december-2026.devpost.com/). OpenAI Codex developed the project and tests at Ayush Ojha’s request. See the [full credits and limitations](projects/relay-desk/README.md) for the methods, data and tools used.

## Run locally

Use Node.js 22 or newer and Python 3.12 from the repository root. The browser build uses Node's built-in modules.

```sh
npm test
npm run build
npm start
```

Open [the local app](http://127.0.0.1:8090/relay-desk/). The server binds to loopback. The film streams from Winter Labs.

## Browser checks

In a Python virtual environment, run these commands after the build. The test starts its own server for desktop and mobile checks.

```sh
python -m pip install -r test/requirements.txt
python -m playwright install chromium
python test/flows.py relay-desk
```

To test the hosted app and film playback, run `python test/flows.py relay-desk --url https://winterlabs.srv1165436.hstgr.cloud --video`.

## Source and film

The [application source](projects/relay-desk/) matches the [deployed project snapshot](https://github.com/ayushozha/winter-labs-2026/tree/dc8cd0cb1a2cd9a7dda6793947e6dfe804b2ee85/projects/relay-desk/) byte for byte. The per-project build and test runner are adapted for this repository.

The [Motion Studio composition](https://github.com/ayushozha/winter-labs-2026/tree/dc8cd0cb1a2cd9a7dda6793947e6dfe804b2ee85/motion/relay-desk) includes the creative brief and render checks. [Download the MP4](https://winterlabs.srv1165436.hstgr.cloud/films/relay-desk.mp4) or read the [captions](projects/relay-desk/captions.vtt). The film’s SHA-256 digest is `5f0216b91a463dcdde91abcacef647307d4e719c20849e08d032972ffc7e0501`.
