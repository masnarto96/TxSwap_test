// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract TxRateToken is ERC20, Ownable, ReentrancyGuard {
    uint256 public constant TOTAL_SUPPLY = 50_000_000 * 10**18; // 50 million tokens
    uint256 public constant AIRDROP_ALLOCATION = 5_000_000 * 10**18; // 5 million
    uint256 public constant PRESALE_ALLOCATION = 15_000_000 * 10**18; // 15 million
    uint256 public constant TREASURY_ALLOCATION = 20_000_000 * 10**18; // 20 million
    uint256 public constant LP_ALLOCATION = 10_000_000 * 10**18; // 10 million
    
    uint256 public constant AIRDROP_AMOUNT = 3500 * 10**18; // 3500 TxRate per wallet
    uint256 public constant REFERRAL_BONUS = 150 * 10**18; // 150 TxRate bonus
    uint256 public constant REFERRER_REWARD = 300 * 10**18; // 300 TxRate for referrer
    uint256 public constant CLAIM_FEE = 0.00024 ether; // 0.00024 ETH fee
    
    mapping(address => bool) public hasClaimedAirdrop;
    mapping(address => uint256) public referralBalance;
    mapping(address => bool) public hasReferralClaimed;
    
    uint256 public airdropClaimed;
    bool public airdropActive = true;
    
    event AirdropClaimed(address indexed user, uint256 amount, address indexed referrer);
    event ReferralClaimed(address indexed user, uint256 amount);
    
    constructor(address initialOwner) ERC20("Transaction Rate", "TxRate") Ownable(initialOwner) {
        // Mint initial allocations to contract owner
        _mint(initialOwner, PRESALE_ALLOCATION + TREASURY_ALLOCATION + LP_ALLOCATION);
        // Keep airdrop allocation in contract
        _mint(address(this), AIRDROP_ALLOCATION);
    }
    
    function claimAirdrop(address referrer) external payable nonReentrant {
        require(airdropActive, "Airdrop not active");
        require(!hasClaimedAirdrop[msg.sender], "Already claimed");
        require(msg.value >= CLAIM_FEE, "Insufficient fee");
        require(airdropClaimed + AIRDROP_AMOUNT <= AIRDROP_ALLOCATION, "Airdrop exhausted");
        
        hasClaimedAirdrop[msg.sender] = true;
        airdropClaimed += AIRDROP_AMOUNT;
        
        // Transfer base airdrop amount
        _transfer(address(this), msg.sender, AIRDROP_AMOUNT);
        
        // Handle referral if provided
        if (referrer != address(0) && referrer != msg.sender && hasClaimedAirdrop[referrer]) {
            // Give bonus to claimer
            if (airdropClaimed + REFERRAL_BONUS <= AIRDROP_ALLOCATION) {
                _transfer(address(this), msg.sender, REFERRAL_BONUS);
                airdropClaimed += REFERRAL_BONUS;
            }
            
            // Add reward to referrer's balance
            referralBalance[referrer] += REFERRER_REWARD;
        }
        
        emit AirdropClaimed(msg.sender, AIRDROP_AMOUNT, referrer);
    }
    
    function claimReferralReward() external nonReentrant {
        require(referralBalance[msg.sender] > 0, "No referral balance");
        
        uint256 amount = referralBalance[msg.sender];
        referralBalance[msg.sender] = 0;
        
        // Mint referral rewards from treasury allocation
        _transfer(owner(), msg.sender, amount);
        
        emit ReferralClaimed(msg.sender, amount);
    }
    
    function setAirdropActive(bool _active) external onlyOwner {
        airdropActive = _active;
    }
    
    function withdrawFees() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
    
    function getReferralBalance(address user) external view returns (uint256) {
        return referralBalance[user];
    }
}
