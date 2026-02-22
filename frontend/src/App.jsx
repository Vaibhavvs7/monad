// ─────────────────────────────────────────────────────────────
// App.jsx — ProofPulse Main Application Component (v3)
// ─────────────────────────────────────────────────────────────
import { useState, useCallback, useEffect } from "react";
import { ethers } from "ethers";
import {
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  MONAD_TESTNET,
  getContract,
} from "./contract";
import "./index.css";

// ── Helpers ──────────────────────────────────────────────────
function shortenAddress(addr) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

const WEIGHT_LABELS = {
  1: "⭐ Basic",
  2: "⭐⭐ Strong",
  3: "⭐⭐⭐ Elite",
};

// ── App ──────────────────────────────────────────────────────
export default function App() {
  // wallet
  const [account, setAccount] = useState(null);
  const [signer, setSigner] = useState(null);

  // username (one-time claim only)
  const [currentUsername, setCurrentUsername] = useState(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [showUsernamePrompt, setShowUsernamePrompt] = useState(false);

  // profile (inline, shown when wallet connected)
  const [profileReputation, setProfileReputation] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // search
  const [searchInput, setSearchInput] = useState("");
  const [searchStatus, setSearchStatus] = useState(null);
  const [searchResult, setSearchResult] = useState(null); // { address, username, reputation }

  // endorse form
  const [endorseAddr, setEndorseAddr] = useState("");
  const [endorseWeight, setEndorseWeight] = useState("1");

  // reputation lookup
  const [lookupAddr, setLookupAddr] = useState("");
  const [repScore, setRepScore] = useState(null);
  const [repAddr, setRepAddr] = useState("");

  // transaction status
  const [txStatus, setTxStatus] = useState(null);

  // ── Connect Wallet ──────────────────────────────────────
  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask to use ProofPulse!");
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      const chainId = await window.ethereum.request({ method: "eth_chainId" });

      if (chainId !== MONAD_TESTNET.chainId) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: MONAD_TESTNET.chainId }],
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [MONAD_TESTNET],
            });
          } else {
            throw switchError;
          }
        }
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const walletSigner = provider.getSigner();

      setAccount(accounts[0]);
      setSigner(walletSigner);
    } catch (err) {
      console.error("Wallet connection failed:", err);
      setTxStatus({ type: "error", message: "Wallet connection failed." });
    }
  }, []);

  // ── Fetch Username + Reputation on Connect ─────────────
  useEffect(() => {
    if (!account || !window.ethereum) return;

    async function fetchProfileData() {
      setProfileLoading(true);
      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const contract = getContract(provider);

        const [name, score] = await Promise.all([
          contract.getUsernameOf(account),
          contract.getReputation(account),
        ]);

        if (name && name.length > 0) {
          setCurrentUsername(name);
          setShowUsernamePrompt(false);
        } else {
          setCurrentUsername(null);
          setShowUsernamePrompt(true);
        }

        setProfileReputation(score.toString());
      } catch (err) {
        console.error("Profile fetch failed:", err);
      } finally {
        setProfileLoading(false);
      }
    }

    fetchProfileData();
  }, [account]);

  // ── Set Username (one-time) ─────────────────────────────
  const handleSetUsername = useCallback(async () => {
    if (!signer || !usernameInput.trim()) return;

    const name = usernameInput.trim();

    if (name.length < 3 || name.length > 20) {
      setTxStatus({ type: "error", message: "Username must be 3–20 characters." });
      return;
    }

    try {
      setUsernameLoading(true);
      setTxStatus({ type: "pending", message: "Registering username…" });

      const contract = getContract(signer);
      const tx = await contract.setUsername(name);

      setTxStatus({ type: "pending", message: "Waiting for confirmation…" });
      await tx.wait();

      setCurrentUsername(name);
      setShowUsernamePrompt(false);
      setUsernameInput("");
      setTxStatus({
        type: "success",
        message: `Username "@${name}" registered successfully! 🎉`,
      });
    } catch (err) {
      console.error("Username registration failed:", err);
      const msg =
        err?.reason || err?.data?.message || err?.message || "Transaction failed.";
      setTxStatus({ type: "error", message: msg });
    } finally {
      setUsernameLoading(false);
    }
  }, [signer, usernameInput]);

  // ── Search by Username ──────────────────────────────────
  const handleSearch = useCallback(async () => {
    if (!window.ethereum || !searchInput.trim()) return;

    const query = searchInput.trim();
    setSearchStatus({ type: "pending", message: `Searching for "@${query}"…` });
    setSearchResult(null);

    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const contract = getContract(provider);
      const resolved = await contract.resolveUsername(query);

      if (resolved === ethers.constants.AddressZero) {
        setSearchStatus({ type: "error", message: `No user found for "@${query}".` });
      } else {
        // Fetch their reputation too
        const score = await contract.getReputation(resolved);
        setSearchResult({
          address: resolved,
          username: query,
          reputation: score.toString(),
        });
        setSearchStatus(null);
        setSearchInput("");
      }
    } catch (err) {
      console.error("Search failed:", err);
      setSearchStatus({ type: "error", message: "Search failed. Try again." });
    }
  }, [searchInput]);

  // ── Endorse ─────────────────────────────────────────────
  const handleEndorse = useCallback(async () => {
    if (!signer) return;

    if (!ethers.utils.isAddress(endorseAddr)) {
      setTxStatus({ type: "error", message: "Invalid Ethereum address." });
      return;
    }

    const weight = Number(endorseWeight);

    try {
      setTxStatus({ type: "pending", message: "Sending endorsement transaction…" });

      const contract = getContract(signer);
      const tx = await contract.endorse(endorseAddr, weight);

      setTxStatus({ type: "pending", message: "Waiting for confirmation…" });
      await tx.wait();

      setTxStatus({
        type: "success",
        message: `${WEIGHT_LABELS[weight]} endorsed ${shortenAddress(endorseAddr)} successfully! 🎉`,
      });
      setEndorseAddr("");

      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const readContract = getContract(provider);
        const score = await readContract.getReputation(endorseAddr);
        setRepScore(score.toString());
        setRepAddr(endorseAddr);
      } catch (_) {
        // silent
      }

      // Refresh own profile reputation if the endorsed address is self
      if (account) {
        try {
          const provider = new ethers.providers.Web3Provider(window.ethereum);
          const readContract = getContract(provider);
          const score = await readContract.getReputation(account);
          setProfileReputation(score.toString());
        } catch (_) { }
      }
    } catch (err) {
      console.error("Endorse failed:", err);
      const msg =
        err?.reason || err?.data?.message || err?.message || "Transaction failed.";
      setTxStatus({ type: "error", message: msg });
    }
  }, [signer, endorseAddr, endorseWeight, account]);

  // ── Look up Reputation ──────────────────────────────────
  const handleLookup = useCallback(async () => {
    if (!window.ethereum) return;

    if (!ethers.utils.isAddress(lookupAddr)) {
      setTxStatus({ type: "error", message: "Invalid address for lookup." });
      return;
    }

    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const contract = getContract(provider);
      const score = await contract.getReputation(lookupAddr);

      setRepScore(score.toString());
      setRepAddr(lookupAddr);
    } catch (err) {
      console.error("Lookup failed:", err);
      setTxStatus({ type: "error", message: "Could not fetch reputation." });
    }
  }, [lookupAddr]);

  // ── Render ──────────────────────────────────────────────
  return (
    <div className="app-wrapper">
      {/* ── Floating Background Shapes ── */}
      <div className="bg-shapes" aria-hidden="true">
        <div className="bg-shape shape-1" />
        <div className="bg-shape shape-2" />
        <div className="bg-shape shape-3" />
        <div className="bg-shape shape-4" />
        <div className="bg-shape shape-5" />
        <div className="bg-shape shape-6" />
      </div>

      {/* ── Header ── */}
      <header className="header">
        <h1 className="logo-title">ProofPulse</h1>
        <p className="logo-subtitle">On-chain reputation, powered by trust</p>
      </header>

      {/* ── Username Search Card ── */}
      <div className="card search-card">
        <div className="card-title">Find a User</div>
        <div className="input-group">
          <input
            className="input-field"
            type="text"
            placeholder="Search by username…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button className="btn-action btn-search" onClick={handleSearch}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Search
          </button>
        </div>
        {searchStatus && (
          <div className={`tx-status ${searchStatus.type}`}>
            {searchStatus.type === "pending" && <span className="spinner" />}
            {searchStatus.type === "error" && "✕"}
            <span>{searchStatus.message}</span>
          </div>
        )}
        {/* Search result displayed inline */}
        {searchResult && (
          <div className="search-result-card">
            <div className="search-result-username">@{searchResult.username}</div>
            <div className="search-result-address">{shortenAddress(searchResult.address)}</div>
            <div className="search-result-reputation">
              <span className="search-result-score">{searchResult.reputation}</span>
              <span className="search-result-label">Reputation</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Wallet Card ── */}
      <div className="card">
        <div className="card-title">Wallet</div>
        <button
          className={`btn-connect ${account ? "connected" : "disconnected"}`}
          onClick={connectWallet}
        >
          {account ? (
            <>
              <span className="wallet-dot" />
              <span className="wallet-address">{shortenAddress(account)}</span>
              {currentUsername && (
                <span className="username-badge">@{currentUsername}</span>
              )}
            </>
          ) : (
            "Connect Wallet"
          )}
        </button>
      </div>

      {/* ── Username Claim (one-time, only if no username set) ── */}
      {account && showUsernamePrompt && (
        <div className="card username-card">
          <div className="card-title">Claim Your Username</div>
          <p className="username-hint">
            Choose a unique username (3–20 characters) to make your profile discoverable.
          </p>
          <div className="input-group">
            <div className="username-input-wrapper">
              <span className="username-at">@</span>
              <input
                className="input-field username-input"
                type="text"
                placeholder="your_username"
                maxLength={20}
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSetUsername()}
              />
            </div>
            <button
              className="btn-action btn-primary"
              onClick={handleSetUsername}
              disabled={usernameLoading || !usernameInput.trim()}
            >
              {usernameLoading ? "Claiming…" : "Claim"}
            </button>
          </div>
          {usernameInput.trim().length > 0 && usernameInput.trim().length < 3 && (
            <div className="username-char-count">
              {usernameInput.trim().length}/3 min characters
            </div>
          )}
        </div>
      )}

      {/* ── Inline Profile (shown after wallet connect) ── */}
      {account && (
        <div className="card profile-card">
          <div className="card-title">👤 Your Profile</div>

          {profileLoading ? (
            <div className="profile-loading">
              <span className="spinner" />
              <span>Loading profile…</span>
            </div>
          ) : (
            <>
              <div className="profile-header">
                {currentUsername ? (
                  <div className="profile-username">@{currentUsername}</div>
                ) : (
                  <div className="profile-no-username">No username set</div>
                )}
              </div>

              <div className="profile-info">
                <div className="profile-info-label">Wallet Address</div>
                <div className="profile-info-value mono">{account}</div>
              </div>

              <div className="profile-reputation">
                <div className="reputation-score">{profileReputation ?? "–"}</div>
                <div className="reputation-label">Reputation Score</div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Endorse Card (single row layout) ── */}
      <div className="card">
        <div className="card-title">Endorse a Wallet</div>

        <div className="endorse-row">
          <input
            className="input-field endorse-address"
            type="text"
            placeholder="0x… wallet address"
            value={endorseAddr}
            onChange={(e) => setEndorseAddr(e.target.value)}
          />
          <select
            id="weight-select"
            className="weight-select endorse-weight"
            value={endorseWeight}
            onChange={(e) => setEndorseWeight(e.target.value)}
          >
            <option value="1">⭐ +1</option>
            <option value="2">⭐⭐ +2</option>
            <option value="3">⭐⭐⭐ +3</option>
          </select>
          <button
            className="btn-action btn-primary endorse-btn"
            onClick={handleEndorse}
            disabled={!account}
          >
            Endorse
          </button>
        </div>

        {txStatus && (
          <div className={`tx-status ${txStatus.type}`}>
            {txStatus.type === "pending" && <span className="spinner" />}
            {txStatus.type === "success" && "✓"}
            {txStatus.type === "error" && "✕"}
            <span>{txStatus.message}</span>
          </div>
        )}
      </div>

      {/* ── Reputation Lookup Card ── */}
      <div className="card">
        <div className="card-title">Reputation Lookup</div>
        <div className="input-group">
          <input
            className="input-field"
            type="text"
            placeholder="0x… wallet address"
            value={lookupAddr}
            onChange={(e) => setLookupAddr(e.target.value)}
          />
          <button className="btn-action btn-secondary" onClick={handleLookup}>
            Look Up
          </button>
        </div>

        {repScore !== null && (
          <div className="reputation-display">
            <div className="reputation-score">{repScore}</div>
            <div className="reputation-label">Reputation Score</div>
            <div className="reputation-address">{repAddr}</div>
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="footer">
        <div className="built-on">
          <span className="monad-dot" />
          Built on Monad
        </div>
      </footer>
    </div>
  );
}
