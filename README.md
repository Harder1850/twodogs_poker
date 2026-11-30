# TwoDogs Poker

No-Limit Texas Hold'em with play money, run in the browser against computer players.

Play money only: no real money, no prizes, no sign-up.

## Play the demo
Open `demo/index.html` through a local web server, for example:

    cd demo
    python -m http.server 8765

Then go to http://127.0.0.1:8765/. Choose 1–5 opponents and Easy or Normal, then press Deal.

## Test the engine
    node demo/engine.test.js

The tests check hand ranking, side pots, folding, heads-up blinds, and that no chips are lost over 1,000 computer-only hands.
