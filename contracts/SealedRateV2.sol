// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IERC7984 {
    function confidentialTransfer(address to, euint64 amount) external returns (euint64);
    function confidentialTransferFrom(address from, address to, euint64 amount) external returns (euint64);
    function isOperator(address holder, address spender) external view returns (bool);
}

/// @title SealedRateV2 — FHE payout + ERC-7984 cUSDC settlement
/// Brand funds escrow (setOperator then fund), creator claim computes payout
/// under FHE and settles in confidential token (6dp: milli-USD * 1000).
contract SealedRateV2 is ZamaMultiChainConfig {
    uint64 public constant MAX_VIEWS = 10_000_000;
    IERC7984 public immutable token;
    struct Campaign { address brand; euint64 rate; euint64 cap; euint64 minViews; euint64 minUsBps; euint64 totalSpent; bool active; }
    struct Claim { euint64 payoutMilli; euint64 settledMicro; bool exists; }
    uint256 public campaignCount;
    mapping(uint256 => Campaign) private _c;
    mapping(uint256 => mapping(address => Claim)) private _claims;
    event CampaignCreated(uint256 indexed id, address indexed brand);
    event Funded(uint256 indexed id, address indexed brand);
    event ClaimSettled(uint256 indexed id, address indexed creator);
    constructor(address token_) { token = IERC7984(token_); }

    function createCampaign(externalEuint64 r, bytes calldata rp, externalEuint64 cap, bytes calldata cp,
        externalEuint64 mv, bytes calldata mvp, externalEuint64 mu, bytes calldata mup) external returns (uint256 id) {
        id = campaignCount++;
        Campaign storage c = _c[id];
        c.brand = msg.sender; c.active = true;
        c.rate = FHE.fromExternal(r, rp); c.cap = FHE.fromExternal(cap, cp);
        c.minViews = FHE.fromExternal(mv, mvp); c.minUsBps = FHE.fromExternal(mu, mup);
        c.totalSpent = FHE.asEuint64(0);
        FHE.allowThis(c.rate); FHE.allowThis(c.cap); FHE.allowThis(c.minViews);
        FHE.allowThis(c.minUsBps); FHE.allowThis(c.totalSpent); FHE.allow(c.totalSpent, msg.sender);
        emit CampaignCreated(id, msg.sender);
    }
    /// Brand must first token.setOperator(address(this), until)
    function fund(uint256 id, externalEuint64 amt, bytes calldata proof) external returns (euint64 moved) {
        require(_c[id].active && _c[id].brand == msg.sender, "not brand");
        euint64 amount = FHE.fromExternal(amt, proof);
        FHE.allowThis(amount); FHE.allow(amount, address(token));
        moved = token.confidentialTransferFrom(msg.sender, address(this), amount);
        emit Funded(id, msg.sender);
    }
    function submitClaim(uint256 id, externalEuint64 v, bytes calldata vp, externalEuint64 u, bytes calldata up) external {
        Campaign storage c = _c[id];
        require(c.active, "inactive"); require(!_claims[id][msg.sender].exists, "already claimed");
        euint64 views = FHE.fromExternal(v, vp); euint64 us = FHE.fromExternal(u, up);
        ebool ok = FHE.and(FHE.and(FHE.ge(views, c.minViews), FHE.ge(us, c.minUsBps)), FHE.le(views, MAX_VIEWS));
        euint64 gross = FHE.div(FHE.mul(views, c.rate), 1000);
        euint64 payout = FHE.select(ok, FHE.min(gross, c.cap), FHE.asEuint64(0));
        euint64 micro = FHE.mul(payout, 1000);
        FHE.allowThis(payout); FHE.allow(payout, msg.sender);
        FHE.allowThis(micro); FHE.allow(micro, address(token));
        euint64 settled = token.confidentialTransfer(msg.sender, micro);
        FHE.allowThis(settled); FHE.allow(settled, msg.sender);
        _claims[id][msg.sender] = Claim(payout, settled, true);
        c.totalSpent = FHE.add(c.totalSpent, payout);
        FHE.allowThis(c.totalSpent); FHE.allow(c.totalSpent, c.brand);
        emit ClaimSettled(id, msg.sender);
    }
    function getPayout(uint256 id, address creator) external view returns (euint64) { return _claims[id][creator].payoutMilli; }
    function getSettled(uint256 id, address creator) external view returns (euint64) { return _claims[id][creator].settledMicro; }
    function getTotalSpent(uint256 id) external view returns (euint64) { return _c[id].totalSpent; }
}
