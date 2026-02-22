// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ProofPulse — On-Chain Reputation Protocol (v3 — Username Registry)
/// @notice Allows any wallet to endorse another wallet with a weight of 1–3,
///         and register a unique human-readable username for identity resolution.
///         Built for the Monad blockchain.

contract ProofPulse {

    // ───────── State ─────────

    /// @notice reputation[wallet] → cumulative weighted reputation score
    mapping(address => uint256) public reputation;

    /// @notice hasEndorsed[endorser][target] → true if endorser already endorsed target
    mapping(address => mapping(address => bool)) public hasEndorsed;

    /// @notice usernameToAddress[name] → wallet that owns this username
    mapping(string => address) public usernameToAddress;

    /// @notice addressToUsername[wallet] → username claimed by this wallet
    mapping(address => string) public addressToUsername;

    // ───────── Events ─────────

    /// @notice Emitted every time a successful endorsement is recorded.
    event Endorsed(
        address indexed from,
        address indexed to,
        uint256 weight,
        uint256 newReputation
    );

    /// @notice Emitted when a user registers or updates their username.
    event UsernameSet(address indexed user, string name);

    // ───────── Endorsement Functions ─────────

    /// @notice Endorse another wallet address with a chosen weight.
    /// @param _user   The wallet address you want to endorse.
    /// @param _weight Endorsement strength: 1 (Basic), 2 (Strong), or 3 (Elite).
    function endorse(address _user, uint8 _weight) external {
        require(_user != msg.sender, "Cannot endorse yourself");
        require(!hasEndorsed[msg.sender][_user], "Already endorsed this user");
        require(_weight >= 1 && _weight <= 3, "Weight must be 1, 2, or 3");

        hasEndorsed[msg.sender][_user] = true;
        reputation[_user] += _weight;

        emit Endorsed(msg.sender, _user, _weight, reputation[_user]);
    }

    /// @notice Look up the reputation score of any wallet.
    function getReputation(address _user) external view returns (uint256) {
        return reputation[_user];
    }

    // ───────── Username Functions ─────────

    /// @notice Register or update your username. Must be 3–20 characters.
    ///         Releases the old username if you already have one.
    /// @param _name The desired username string.
    function setUsername(string calldata _name) external {
        // 1. Enforce length: 3–20 characters
        uint256 len = bytes(_name).length;
        require(len >= 3 && len <= 20, "Name must be 3-20 chars");

        // 2. Release old username if updating
        string memory oldName = addressToUsername[msg.sender];
        if (bytes(oldName).length > 0) {
            delete usernameToAddress[oldName];
        }

        // 3. Ensure uniqueness
        require(usernameToAddress[_name] == address(0), "Username already taken");

        // 4. Store bidirectional mapping
        usernameToAddress[_name] = msg.sender;
        addressToUsername[msg.sender] = _name;

        // 5. Emit event for indexing
        emit UsernameSet(msg.sender, _name);
    }

    /// @notice Resolve a username to its wallet address.
    /// @param _name The username to look up.
    /// @return The wallet address (or address(0) if not found).
    function resolveUsername(string calldata _name) external view returns (address) {
        return usernameToAddress[_name];
    }

    /// @notice Get the username of a wallet address.
    /// @param _user The wallet address to query.
    /// @return The username string (or empty string if none set).
    function getUsernameOf(address _user) external view returns (string memory) {
        return addressToUsername[_user];
    }
}
