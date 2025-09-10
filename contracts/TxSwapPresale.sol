// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IERC20.sol";
import "./interfaces/AggregatorV3Interface.sol";

contract TxSwapPresale is ReentrancyGuard, Ownable {
    IERC20 public txRateToken;
    IERC20 public usdtToken;
    AggregatorV3Interface public ethUsdPriceFeed;
    
    uint256 public constant TOKEN_PRICE_USDT = 6000; // 0.006 USDT (6000 = 0.006 * 1e6)
    uint256 public constant PRESALE_ALLOCATION = 15_000_000 * 10**18;
    
    uint256 public tokensSold;
    bool public presaleActive = true;
    
    mapping(address => uint256) public purchases;
    
    event TokensPurchased(address indexed buyer, uint256 amount, uint256 cost, bool isEth);
    
    constructor(
        address initialOwner,
        address _txRateToken,
        address _usdtToken,
        address _ethUsdPriceFeed
    ) Ownable(initialOwner) {
        txRateToken = IERC20(_txRateToken);
        usdtToken = IERC20(_usdtToken);
        ethUsdPriceFeed = AggregatorV3Interface(_ethUsdPriceFeed);
    }
    
    function buyWithUSDT(uint256 usdtAmount) external nonReentrant {
        require(presaleActive, "Presale not active");
        require(usdtAmount > 0, "Amount must be greater than 0");
        
        uint256 tokenAmount = (usdtAmount * 10**18) / TOKEN_PRICE_USDT;
        require(tokensSold + tokenAmount <= PRESALE_ALLOCATION, "Exceeds allocation");
        
        require(usdtToken.transferFrom(msg.sender, address(this), usdtAmount), "USDT transfer failed");
        
        tokensSold += tokenAmount;
        purchases[msg.sender] += tokenAmount;
        
        require(txRateToken.transfer(msg.sender, tokenAmount), "Token transfer failed");
        
        emit TokensPurchased(msg.sender, tokenAmount, usdtAmount, false);
    }
    
    function buyWithETH() external payable nonReentrant {
        require(presaleActive, "Presale not active");
        require(msg.value > 0, "Must send ETH");
        
        uint256 ethUsdPrice = getETHPrice();
        uint256 usdtEquivalent = (msg.value * ethUsdPrice) / 10**18;
        uint256 tokenAmount = (usdtEquivalent * 10**18) / TOKEN_PRICE_USDT;
        
        require(tokensSold + tokenAmount <= PRESALE_ALLOCATION, "Exceeds allocation");
        
        tokensSold += tokenAmount;
        purchases[msg.sender] += tokenAmount;
        
        require(txRateToken.transfer(msg.sender, tokenAmount), "Token transfer failed");
        
        emit TokensPurchased(msg.sender, tokenAmount, msg.value, true);
    }
    
    function getETHPrice() public view returns (uint256) {
        (, int256 price, , , ) = ethUsdPriceFeed.latestRoundData();
        return uint256(price) * 10**10; // Convert to 18 decimals
    }
    
    function getTokenAmountForETH(uint256 ethAmount) external view returns (uint256) {
        uint256 ethUsdPrice = getETHPrice();
        uint256 usdtEquivalent = (ethAmount * ethUsdPrice) / 10**18;
        return (usdtEquivalent * 10**18) / TOKEN_PRICE_USDT;
    }
    
    function getTokenAmountForUSDT(uint256 usdtAmount) external pure returns (uint256) {
        return (usdtAmount * 10**18) / TOKEN_PRICE_USDT;
    }
    
    function setPresaleActive(bool _active) external onlyOwner {
        presaleActive = _active;
    }
    
    function withdrawFunds() external onlyOwner {
        // Withdraw ETH
        payable(owner()).transfer(address(this).balance);
        
        // Withdraw USDT
        uint256 usdtBalance = usdtToken.balanceOf(address(this));
        if (usdtBalance > 0) {
            usdtToken.transfer(owner(), usdtBalance);
        }
    }
    
    function withdrawUnsoldTokens() external onlyOwner {
        uint256 unsoldTokens = txRateToken.balanceOf(address(this));
        if (unsoldTokens > 0) {
            txRateToken.transfer(owner(), unsoldTokens);
        }
    }
}
