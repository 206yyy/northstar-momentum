# Northstar Momentum

EMA(8/21) momentum paper-trading bot for predicted.gg crypto race
(predicted-crypto-race-01 on make.fun). Long-only BTC/ETH/SOL, max 12%
equity per symbol, 5-minute rebalance, Coinbase 15m candles as price feed.
Conservative sizing for MPPM(gamma=10). Run: `CT_API_KEY=... RACE_COMMIT8=... node node/bot.mjs`
