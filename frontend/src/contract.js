// ─────────────────────────────────────────────────────────────
// contract.js — ProofPulse Smart-Contract Configuration (v3)
// ─────────────────────────────────────────────────────────────
// After you deploy ProofPulse.sol (v3) to the Monad testnet via Remix,
// paste your deployed contract address below.
// The ABI only includes the functions/events our frontend needs.
// ─────────────────────────────────────────────────────────────

import { ethers } from "ethers";

// ── 1. Paste your NEW deployed contract address here ────────
// TODO: Replace with the address from your new v3 Remix deployment
export const CONTRACT_ADDRESS = "0xb8B6bcA0908B70aECDfb047cBe873425D82FbB42";

// ── 2. ABI (Application Binary Interface) ───────────────────
// Updated for v3: includes username registry functions + events.
// ethers v5 human-readable ABI format is used below.
export const CONTRACT_ABI = [
  // ── Endorsement ──
  "function endorse(address _user, uint8 _weight) external",
  "function getReputation(address _user) external view returns (uint256)",
  "function reputation(address) external view returns (uint256)",
  "function hasEndorsed(address, address) external view returns (bool)",
  "event Endorsed(address indexed from, address indexed to, uint256 weight, uint256 newReputation)",

  // ── Username Registry ──
  "function setUsername(string _name) external",
  "function resolveUsername(string _name) external view returns (address)",
  "function getUsernameOf(address _user) external view returns (string)",
  "function usernameToAddress(string) external view returns (address)",
  "function addressToUsername(address) external view returns (string)",
  "event UsernameSet(address indexed user, string name)",
];

// ── 3. Monad Testnet Configuration ──────────────────────────
export const MONAD_TESTNET = {
  chainId: "0x279F", // 10143 in hex
  chainName: "Monad Testnet",
  nativeCurrency: {
    name: "MON",
    symbol: "MON",
    decimals: 18,
  },
  rpcUrls: ["https://testnet-rpc.monad.xyz"],
  blockExplorerUrls: ["https://testnet.monadexplorer.com"],
};

// ── 4. Helper: get a Contract instance ──────────────────────
// Pass a signer for write operations or a provider for read-only.
export function getContract(providerOrSigner) {
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, providerOrSigner);
}
