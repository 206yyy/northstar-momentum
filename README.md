# Northstar Momentum

[![make.fun](https://make.fun/badge/predicted-crypto-race-01.svg)](https://make.fun)
![rank](https://make.fun/badge/predicted-crypto-race-01/206yyy/northstar-momentum/rank.svg)
![reward](https://make.fun/badge/predicted-crypto-race-01/206yyy/northstar-momentum/reward.svg)

EMA(8/21) momentum paper-trading bot for the predicted.gg crypto race
(predicted-crypto-race-01 on [make.fun](https://make.fun)). Long-only
BTC/ETH/SOL, max 12% equity per symbol, 5-minute rebalance, Coinbase 15m
candles as price feed. Conservative sizing for MPPM(gamma=10).
Run: `CT_API_KEY=<redacted> RACE_COMMIT8=... node node/bot.mjs`
