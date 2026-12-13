# TwoDogs player accounts

A separate passkey account service. The poker games stay available to guests. Account creation collects no email and does not enroll anyone in news. A synced passkey can be used from another compatible device; a lost sole passkey is not recoverable in this version. Account deletion demands a fresh sign-in and revokes all of that player's sessions.

## Local

Run npm ci, npm run build, npm run db:local, and npm run dev from this directory. Open http://localhost:8979 on the same computer. With the dev server running, npm test checks account API behavior and the Chrome create → reload → sign out → sign in → delete flow with a virtual authenticator.

## Hosted service

The production environment is separate from the existing twodogs-poker Worker. Its only domain is accounts.twodogspoker.com and its own D1 binding stores player profiles, passkey public keys, and expiring sign-in records. Apply schema.sql to the dedicated production D1 only. Use npm run build and npx wrangler deploy --env production. Do not publish the navigation link on the public homepage until the hosted flow passes over HTTPS. To remove access without altering the games, remove the account link and disable only the dedicated accounts service route. Do not destroy its database to roll back a release.
