# FRACTURE FIELD / 裂场

A touch-first Breakout vertical slice built around visible fracture networks.
The first hit creates connected stress lines; returning to any connected node
collapses the network. Large chains charge an eight-second PRISM split-ball
window, while ETCH, RESONANCE, and CRITICAL progressively expand propagation.

```bash
npm install
npm run dev -- --host 127.0.0.1
npm run verify
```

The release build includes an AlterU live leaderboard, cross-user profile
navigation, a permanent game UUID, and a relative-path Vite build suitable for
GitHub Pages subpaths. Outside AlterU, the leaderboard shows an honest product
entry instead of synthetic scores.
