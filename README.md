# TwoDogs Poker

No-Limit Texas Hold'em with play money, run in the browser against computer players.

Play money only: no real money, no prizes, no sign-up.

## Play the demo
Open `demo/index.html` through a local web server, for example:

    cd demo
    python -m http.server 8765

Then go to http://127.0.0.1:8765/. Choose a table size (2–6 or 10 seats), set the difficulty, then press **Deal first hand**. The house dealer deals and the D chip moves clockwise to the next active seat when you choose **Shuffle & deal**. The 10-seat table is you and nine computer opponents.

## Test the engine
    node demo/engine.test.js

The tests check hand ranking, side pots, folding, heads-up blinds, clockwise dealing with ten seats, and chip conservation over 1,000 computer-only hands.
