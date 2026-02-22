# ProofPulse v3 — Username Registry + Searchable Profiles Guide

> **Audience**: Beginner-friendly. If you're new to blockchain and Solidity, this guide explains every step from scratch.

---

## Table of Contents

1. [What Changed and Why](#1-what-changed-and-why)
2. [Updated Solidity Contract](#2-updated-solidity-contract)
3. [Recompile & Redeploy in Remix](#3-recompile--redeploy-in-remix)
4. [Copy the New ABI](#4-copy-the-new-abi)
5. [Update the Frontend](#5-update-the-frontend)
6. [Test Username Registry](#6-test-username-registry)
7. [Test Weighted Endorsements](#7-test-weighted-endorsements)
8. [Verify on Monad Explorer](#8-verify-on-monad-explorer)
9. [Common Errors & Debugging](#9-common-errors--debugging)

---

## 1. What Changed and Why

### Before (v2)
Wallet-based identity only. Users were identified solely by their Ethereum address. The contract supported weighted endorsements (1–3).

### After (v3)
Users can now **register a unique username** mapped to their wallet address. Other users can **search by username** and view the associated profile. All identity resolution is fully on-chain.

| Feature | v2 | v3 |
|---------|----|----|
| Endorsements | ✅ Weighted (1–3) | ✅ Unchanged |
| Identity | Wallet address only | ✅ Username + wallet |
| Search | By address only | ✅ By username |
| Profile page | None | ✅ `/profile/{address}` |

### New Solidity Additions

| Addition | Purpose |
|----------|---------|
| `usernameToAddress` mapping | Resolve a username to its wallet |
| `addressToUsername` mapping | Look up the username for a wallet |
| `setUsername(string)` | Register or update a username (3–20 chars) |
| `resolveUsername(string)` | View function to resolve username → address |
| `getUsernameOf(address)` | View function to get a wallet's username |
| `UsernameSet` event | Emitted on username registration/update |

### Why Do We Need to Redeploy?

**Smart contracts are immutable.** Once deployed, their code cannot be changed. Since we added new state variables and functions, we must deploy a **brand new contract** at a **new address**. The old v2 contract still exists on-chain but won't be used.

---

## 2. Updated Solidity Contract

Open `contracts/ProofPulse.sol` — the full updated contract is:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ProofPulse — On-Chain Reputation Protocol (v3 — Username Registry)
/// @notice Allows any wallet to endorse another wallet with a weight of 1–3,
///         and register a unique human-readable username for identity resolution.
///         Built for the Monad blockchain.

contract ProofPulse {

    // ───────── State ─────────

    mapping(address => uint256) public reputation;
    mapping(address => mapping(address => bool)) public hasEndorsed;
    mapping(string => address) public usernameToAddress;
    mapping(address => string) public addressToUsername;

    // ───────── Events ─────────

    event Endorsed(
        address indexed from,
        address indexed to,
        uint256 weight,
        uint256 newReputation
    );

    event UsernameSet(address indexed user, string name);

    // ───────── Endorsement Functions ─────────

    function endorse(address _user, uint8 _weight) external {
        require(_user != msg.sender, "Cannot endorse yourself");
        require(!hasEndorsed[msg.sender][_user], "Already endorsed this user");
        require(_weight >= 1 && _weight <= 3, "Weight must be 1, 2, or 3");

        hasEndorsed[msg.sender][_user] = true;
        reputation[_user] += _weight;

        emit Endorsed(msg.sender, _user, _weight, reputation[_user]);
    }

    function getReputation(address _user) external view returns (uint256) {
        return reputation[_user];
    }

    // ───────── Username Functions ─────────

    function setUsername(string calldata _name) external {
        uint256 len = bytes(_name).length;
        require(len >= 3 && len <= 20, "Name must be 3-20 chars");

        string memory oldName = addressToUsername[msg.sender];
        if (bytes(oldName).length > 0) {
            delete usernameToAddress[oldName];
        }

        require(usernameToAddress[_name] == address(0), "Username already taken");

        usernameToAddress[_name] = msg.sender;
        addressToUsername[msg.sender] = _name;

        emit UsernameSet(msg.sender, _name);
    }

    function resolveUsername(string calldata _name) external view returns (address) {
        return usernameToAddress[_name];
    }

    function getUsernameOf(address _user) external view returns (string memory) {
        return addressToUsername[_user];
    }
}
```

### What Changed from v2

| # | Change | Why |
|---|--------|-----|
| 1 | Added `usernameToAddress` mapping | Resolve username → wallet address |
| 2 | Added `addressToUsername` mapping | Reverse lookup: wallet → username |
| 3 | Added `setUsername()` function | Register/update a username with validation |
| 4 | Added `resolveUsername()` view | Public read to look up a username |
| 5 | Added `getUsernameOf()` view | Public read to get a wallet's username |
| 6 | Added `UsernameSet` event | Enables indexing and UI tracking |

**All existing endorsement logic is completely unchanged.**

---

## 3. Recompile & Redeploy in Remix

### Step 1: Open Remix IDE
Go to [https://remix.ethereum.org](https://remix.ethereum.org)

### Step 2: Create / Update the Contract File
1. In the **File Explorer** panel, open or create `ProofPulse.sol`
2. Paste the entire updated contract from Section 2
3. Save (Ctrl+S)

### Step 3: Compile
1. Click the **Solidity Compiler** tab (wrench icon)
2. Set compiler version to `0.8.20`
3. Click **"Compile ProofPulse.sol"**
4. ✅ Green checkmark — no errors

### Step 4: Connect MetaMask to Monad Testnet
Ensure MetaMask is set to **Monad Testnet** (Chain ID `10143`):

| Field | Value |
|-------|-------|
| Network Name | Monad Testnet |
| RPC URL | `https://testnet-rpc.monad.xyz` |
| Chain ID | `10143` |
| Currency Symbol | `MON` |
| Block Explorer | `https://testnet.monadexplorer.com` |

### Step 5: Deploy
1. Click the **Deploy & Run** tab (Ethereum icon)
2. Set **Environment** to **"Injected Provider - MetaMask"**
3. Confirm it says **Monad Testnet**
4. Select **ProofPulse** in the contract dropdown
5. Click **"Deploy"** → MetaMask confirms → wait for mining

### Step 6: Copy the New Contract Address
1. In **Deployed Contracts**, click the copy icon next to your contract
2. **Save this address** — you'll paste it in the frontend

> ⚠️ **Important**: This is a NEW address, different from your v2 contract.

---

## 4. Copy the New ABI

### Option A: Use Our Human-Readable ABI (Recommended)
`contract.js` already has the full v3 ABI. Just update the contract address (next section).

### Option B: Copy Raw JSON ABI from Remix (Optional)
1. Go to the **Solidity Compiler** tab
2. After compiling, click **"ABI"** to copy JSON to clipboard

---

## 5. Update the Frontend

### Step 1: Update the Contract Address
Open `frontend/src/contract.js` and replace:

```js
export const CONTRACT_ADDRESS = "0x_YOUR_NEW_V3_ADDRESS_HERE";
```

### Step 2: Verify the ABI
The ABI in `contract.js` already includes all v3 functions:

```js
export const CONTRACT_ABI = [
  // Endorsement (unchanged from v2)
  "function endorse(address _user, uint8 _weight) external",
  "function getReputation(address _user) external view returns (uint256)",
  "function reputation(address) external view returns (uint256)",
  "function hasEndorsed(address, address) external view returns (bool)",
  "event Endorsed(address indexed from, address indexed to, uint256 weight, uint256 newReputation)",

  // Username Registry (NEW in v3)
  "function setUsername(string _name) external",
  "function resolveUsername(string _name) external view returns (address)",
  "function getUsernameOf(address _user) external view returns (string)",
  "function usernameToAddress(string) external view returns (address)",
  "function addressToUsername(address) external view returns (string)",
  "event UsernameSet(address indexed user, string name)",
];
```

### Step 3: Install New Dependency
The frontend now uses `react-router-dom` for page routing. If you haven't installed it:

```bash
cd frontend
npm install react-router-dom
```

### Step 4: Frontend Code Changes (Already Done)

| File | What Changed |
|------|-------------|
| `main.jsx` | Wrapped app in `BrowserRouter` for routing |
| `App.jsx` | Added routing, username registration/update card, search bar, profile link |
| `ProfilePage.jsx` | New component — displays username, wallet address, reputation |
| `index.css` | New styles for search, username cards, profile page, badges |

---

## 6. Test Username Registry

### Step 1: Start the Frontend
```bash
cd frontend
npm run dev
```

### Step 2: Connect Your Wallet
1. Click **"Connect Wallet"**
2. Approve in MetaMask → ensure **Monad Testnet**

### Step 3: Claim a Username
1. After connecting, a **"Claim Your Username"** card appears
2. Type your desired username (3–20 characters) with the `@` prefix shown
3. Click **"Claim"**
4. MetaMask will pop up — confirm the transaction
5. Wait for confirmation → your username badge appears next to your wallet address

### Step 4: Search for a User
1. In the **"Find a User"** card at the top, type a username
2. Click **"Search"** (or press Enter)
3. If found, you'll be navigated to `/profile/{address}`
4. If not found, an error message appears

### Step 5: View a Profile
The profile page at `/profile/{address}` shows:
- Username (if set)
- Full wallet address
- Reputation score
- A "← Back to Home" link

### Step 6: Update Your Username
1. After claiming, an **"Update Username"** card appears
2. Enter a new username → click **"Update"**
3. The old username is released and becomes available for others to claim

---

## 7. Test Weighted Endorsements

Same as v2 — the endorsement system is unchanged:

1. Select a weight (⭐ Basic / ⭐⭐ Strong / ⭐⭐⭐ Elite)
2. Paste a wallet address
3. Click **"Endorse"**
4. Look up the endorsed address to see their updated reputation
5. Click **"View Full Profile →"** to navigate to their profile page

---

## 8. Verify on Monad Explorer

1. Go to [https://testnet.monadexplorer.com](https://testnet.monadexplorer.com)
2. Paste your **contract address** in the search bar
3. For username transactions, check the **Logs** for `UsernameSet` events:
   - `user` — the wallet that registered
   - `name` — the username they chose

---

## 9. Common Errors & Debugging

| Error | Cause | Fix |
|-------|-------|-----|
| `"Name must be 3-20 chars"` | Username too short or too long | Use 3–20 characters |
| `"Username already taken"` | Another wallet owns this name | Choose a different username |
| `"Cannot endorse yourself"` | You entered your own wallet address | Use a different address |
| `"Already endorsed this user"` | Duplicate endorsement | Each wallet can only endorse another once |
| `"No user found"` (search) | Username doesn't exist on-chain | Check spelling or the user hasn't registered |
| `"execution reverted"` (no reason) | Wrong ABI or old contract address | Update `contract.js` with new v3 address |
| MetaMask "wrong network" | Not on Monad Testnet | Switch to Chain ID 10143 |
| Profile page shows nothing | MetaMask not connected | Connect wallet first, then visit the profile |
| Frontend shows old UI | Browser cache | Hard refresh (Ctrl+Shift+R) |

### Debugging Tips

1. **Open the browser console** (F12 → Console) for detailed error messages
2. **Check MetaMask activity** to see if transactions were submitted
3. **Verify on Monad Explorer** that the contract exists at the correct address
4. **Two wallets needed** for endorsements (can't endorse yourself)

---

## Summary of All Changed Files

| File | What Changed |
|------|-------------|
| `contracts/ProofPulse.sol` | Added username mappings, `setUsername`, `resolveUsername`, `getUsernameOf`, `UsernameSet` event |
| `frontend/src/contract.js` | Updated ABI with username functions/events, placeholder for new v3 address |
| `frontend/src/main.jsx` | Wrapped app in `BrowserRouter` for routing |
| `frontend/src/App.jsx` | Added routing, username registration/update, search bar, profile navigation |
| `frontend/src/ProfilePage.jsx` | **NEW** — Profile page component |
| `frontend/src/index.css` | Added styles for search card, username cards, badges, profile page |
| `GUIDE.md` | This file — comprehensive v3 upgrade guide |
