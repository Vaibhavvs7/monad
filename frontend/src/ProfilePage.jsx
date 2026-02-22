// ─────────────────────────────────────────────────────────────
// ProfilePage.jsx — ProofPulse User Profile Page
// ─────────────────────────────────────────────────────────────
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ethers } from "ethers";
import { getContract } from "./contract";

function shortenAddress(addr) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

export default function ProfilePage() {
  const { address } = useParams();

  const [username, setUsername] = useState(null);
  const [repScore, setRepScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchProfile() {
      if (!address || !ethers.utils.isAddress(address)) {
        setError("Invalid wallet address.");
        setLoading(false);
        return;
      }

      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const contract = getContract(provider);

        const [name, score] = await Promise.all([
          contract.getUsernameOf(address),
          contract.getReputation(address),
        ]);

        setUsername(name || null);
        setRepScore(score.toString());
      } catch (err) {
        console.error("Profile fetch failed:", err);
        setError("Could not load profile. Make sure you're connected to Monad Testnet.");
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [address]);

  return (
    <div className="app-wrapper">
      {/* ── Header ── */}
      <header className="header">
        <Link to="/" className="logo-link">
          <h1 className="logo-title">ProofPulse</h1>
        </Link>
        <p className="logo-subtitle">On-chain reputation, powered by trust</p>
      </header>

      {/* ── Profile Card ── */}
      <div className="card profile-card">
        <div className="card-title">Profile</div>

        {loading && (
          <div className="profile-loading">
            <span className="spinner" />
            <span>Loading profile…</span>
          </div>
        )}

        {error && (
          <div className="tx-status error">
            <span>✕</span>
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Username */}
            <div className="profile-header">
              {username ? (
                <div className="profile-username">@{username}</div>
              ) : (
                <div className="profile-no-username">No username set</div>
              )}
            </div>

            {/* Wallet Address */}
            <div className="profile-info">
              <div className="profile-info-label">Wallet Address</div>
              <div className="profile-info-value mono">{address}</div>
            </div>

            {/* Reputation */}
            <div className="profile-reputation">
              <div className="reputation-score">{repScore}</div>
              <div className="reputation-label">Reputation Score</div>
            </div>
          </>
        )}
      </div>

      {/* ── Back Link ── */}
      <Link to="/" className="back-link">
        ← Back to Home
      </Link>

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
