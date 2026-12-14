# Baghdad Rush

Baghdad Rush is a browser racing game set at Dusk Marina. The live installable build is at [Baghdad Rush](https://baghdad-rush-73mh.erenjeager078.chatgpt.site).

## Build and test

Use Node.js 22 or newer. Run `npm ci` and `npm run build`, then serve `dist/` on HTTPS or localhost. The build generates `dist/sw.js` with content hashes of the release files, so unchanged assets can be reused when an update is installed.

Run `node verify.mjs`, `node physics.mjs` and `node assist.mjs` to check models and race behavior.

## Install and update on Android

Open the live game in Chrome. In the garage, open **? → App → Install app**, or use **Install app** in Chrome’s menu. The app can be launched from your home screen.

From the garage, open **? → App → Check for updates**. After a new version downloads, select **Apply update**. The game reloads and preserves the preferences saved on that device. Fresh installs and uncached race assets need a network connection.

Publishing a rebuilt `dist/` to the live site makes the new release available to installed copies. Changes committed to a separate GitHub repository still need to be deployed to the live site. Models, textures, audio, and their attribution are listed in `dist/credits.html`.
