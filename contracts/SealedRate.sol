// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SealedRate — confidential creator payouts (Zama FHE, BSC testnet)
/// @notice Brand encrypts rate/cap/rules, creator encrypts views/US share.
///         The contract computes the capped payout entirely on ciphertexts.
///         Only the creator can decrypt their payout; only the brand can
///         decrypt total spent. Rates and views are never revealed on-chain.
/// @dev Units: money in milli-USD ($5.00 = 5000). Rate = milli-USD per
///      1,000 views. US share in basis points (40% = 4000).
///      Honest limit: FHE proves the maths on submitted numbers, not that
///      view counts are true — production needs platform-signed analytics.
contract SealedRate is ZamaMultiChainConfig {
    uint64 public constant MAX_VIEWS = 10_000_000; // overflow guard for mul

    struct Campaign {
        address brand;
        euint64 ratePerKViewsMilli;
        euint64 capMilli;
        euint64 minViews;
        euint64 minUsBps;
        euint64 totalSpentMilli;
        bool active;
    }

    struct Claim {
        address creator;
        euint64 payoutMilli;
        bool exists;
    }

    uint256 public campaignCount;
    mapping(uint256 => Campaign) private _campaigns;
    mapping(uint256 => mapping(address => Claim)) private _claims;

    event CampaignCreated(uint256 indexed campaignId, address indexed brand);
    event ClaimSubmitted(uint256 indexed campaignId, address indexed creator);

    function createCampaign(
        externalEuint64 encRate,
        bytes calldata rateProof,
        externalEuint64 encCap,
        bytes calldata capProof,
        externalEuint64 encMinViews,
        bytes calldata minViewsProof,
        externalEuint64 encMinUsBps,
        bytes calldata minUsProof
    ) external returns (uint256 campaignId) {
        campaignId = campaignCount++;
        Campaign storage c = _campaigns[campaignId];
        c.brand = msg.sender;
        c.ratePerKViewsMilli = FHE.fromExternal(encRate, rateProof);
        c.capMilli = FHE.fromExternal(encCap, capProof);
        c.minViews = FHE.fromExternal(encMinViews, minViewsProof);
        c.minUsBps = FHE.fromExternal(encMinUsBps, minUsProof);
        c.totalSpentMilli = FHE.asEuint64(0);
        c.active = true;

        FHE.allowThis(c.ratePerKViewsMilli);
        FHE.allowThis(c.capMilli);
        FHE.allowThis(c.minViews);
        FHE.allowThis(c.minUsBps);
        FHE.allowThis(c.totalSpentMilli);
        FHE.allow(c.totalSpentMilli, msg.sender); // brand sees total spent only
        emit CampaignCreated(campaignId, msg.sender);
    }

    function submitClaim(
        uint256 campaignId,
        externalEuint64 encViews,
        bytes calldata viewsProof,
        externalEuint64 encUsBps,
        bytes calldata usProof
    ) external {
        Campaign storage c = _campaigns[campaignId];
        require(c.active, "campaign inactive");
        require(!_claims[campaignId][msg.sender].exists, "already claimed");

        euint64 views = FHE.fromExternal(encViews, viewsProof);
        euint64 usBps = FHE.fromExternal(encUsBps, usProof);

        ebool eligible = FHE.and(
            FHE.and(FHE.ge(views, c.minViews), FHE.ge(usBps, c.minUsBps)),
            FHE.le(views, MAX_VIEWS)
        );
        euint64 grossMilli = FHE.div(FHE.mul(views, c.ratePerKViewsMilli), 1000);
        euint64 cappedMilli = FHE.min(grossMilli, c.capMilli);
        euint64 payoutMilli = FHE.select(eligible, cappedMilli, FHE.asEuint64(0));

        _claims[campaignId][msg.sender] = Claim(msg.sender, payoutMilli, true);
        FHE.allowThis(payoutMilli);
        FHE.allow(payoutMilli, msg.sender); // creator-only decrypt

        c.totalSpentMilli = FHE.add(c.totalSpentMilli, payoutMilli);
        FHE.allowThis(c.totalSpentMilli);
        FHE.allow(c.totalSpentMilli, c.brand);

        emit ClaimSubmitted(campaignId, msg.sender);
    }

    function getPayout(uint256 campaignId, address creator) external view returns (euint64) {
        return _claims[campaignId][creator].payoutMilli;
    }

    function getTotalSpent(uint256 campaignId) external view returns (euint64) {
        return _campaigns[campaignId].totalSpentMilli;
    }

    function campaignBrand(uint256 campaignId) external view returns (address) {
        return _campaigns[campaignId].brand;
    }
}
