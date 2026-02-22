# ⚡ ProofPulse

**On-chain reputation protocol built on Monad.**

ProofPulse is a decentralized reputation system where any wallet can endorse another wallet address. Each endorsement is permanently recorded on the Monad blockchain, building a public, tamper-proof trust score.

---

## 🚀 Features

- **Endorse any wallet** — one click, permanently on-chain
- **Reputation scores** — publicly queryable for any address
- **No double-endorsing** — each wallet can only endorse another once
- **No self-endorsement** — the contract blocks it
- **MetaMask integration** — auto-adds Monad testnet
- **Transaction status** — real-time pending/success/error feedback

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Blockchain | [Monad](https://monad.xyz) (EVM-compatible) |
| Smart Contract | Solidity ^0.8.20 |
| Frontend | React + Vite |
| Blockchain SDK | ethers.js v5 |
| Wallet | MetaMask |

## 📁 Project Structure

```
monad-blitz-Hackathon/
├── contracts/
│   └── ProofPulse.sol          ← Solidity smart contract
├── frontend/
│   ├── src/
│   │   ├── App.jsx             ← Main UI component
│   │   ├── contract.js         ← ABI + contract address + Monad config
│   │   ├── index.css           ← Styles (dark theme, glassmorphism)
│   │   └── main.jsx            ← React entry point
│   ├── index.html
│   └── package.json
├── GUIDE.md                    ← Full beginner's guide
└── README.md
```

## ⚡ Quick Start

```bash
# 1. Install dependencies
cd frontend
npm install

# 2. Deploy ProofPulse.sol via Remix (see GUIDE.md)

# 3. Paste your contract address into src/contract.js

# 4. Run the app
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and connect MetaMask.

## 📖 Full Guide

See **[GUIDE.md](./GUIDE.md)** for:
- Blockchain concepts explained (EVM, RPC, ABI, Gas)
- MetaMask setup & Monad testnet configuration
- Step-by-step deployment via Remix
- How to get free testnet MON
- Hackathon demo script

## 🌐 Monad Testnet

| Key | Value |
|---|---|
| Chain ID | `10143` |
| RPC | `https://testnet-rpc.monad.xyz` |
| Explorer | [testnet.monadexplorer.com](https://testnet.monadexplorer.com) |
| Faucet | [testnet.monad.xyz](https://testnet.monad.xyz) |

## 📜 Smart Contract

The entire on-chain logic is ~60 lines of Solidity:

- `endorse(address)` — endorse a wallet (increases their reputation by 1)
- `getReputation(address)` — query any wallet's reputation score
- `Endorsed` event — emitted on every endorsement

## 🏗️ Built on Monad

ProofPulse is built specifically for the Monad blockchain — fast, EVM-compatible, and designed for high throughput.

---

*Built for Monad Blitz Hackathon*