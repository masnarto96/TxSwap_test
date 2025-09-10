// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IERC20.sol";

contract TxSwapDEX is ReentrancyGuard, Ownable {
    IERC20 public txRateToken;
    IERC20 public wxethToken; // WxETH token
    IERC20 public usdtToken;
    
    uint256 public constant SWAP_REWARD = 50 * 10**18; // 50 TxRate
    uint256 public constant TXRATE_PAIR_BONUS = 100 * 10**18; // 100 TxRate for TxRate pairs
    uint256 public constant LP_REWARD_POOL = 500 * 10**18; // 500 TxRate per swap for LP holders
    
    struct LiquidityPool {
        uint256 token0Reserve;
        uint256 token1Reserve;
        uint256 totalLiquidity;
        mapping(address => uint256) liquidityBalance;
    }
    
    mapping(bytes32 => LiquidityPool) public pools;
    mapping(address => uint256) public totalLPValue; // Track LP value in USDT
    uint256 public totalLPValueAll;
    
    address[] public lpHolders;
    mapping(address => bool) public isLPHolder;
    
    event Swap(address indexed user, address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut);
    event LiquidityAdded(address indexed user, address token0, address token1, uint256 amount0, uint256 amount1);
    event LiquidityRemoved(address indexed user, address token0, address token1, uint256 amount0, uint256 amount1);
    event SwapRewardDistributed(address indexed user, uint256 reward);
    event LPRewardDistributed(address indexed lpHolder, uint256 reward);
    
    constructor(
        address initialOwner,
        address _txRateToken,
        address _wxethToken,
        address _usdtToken
    ) Ownable(initialOwner) {
        txRateToken = IERC20(_txRateToken);
        wxethToken = IERC20(_wxethToken);
        usdtToken = IERC20(_usdtToken);
    }
    
    function getPoolKey(address token0, address token1) public pure returns (bytes32) {
        return token0 < token1 ? keccak256(abi.encodePacked(token0, token1)) : keccak256(abi.encodePacked(token1, token0));
    }
    
    function addLiquidity(
        address token0,
        address token1,
        uint256 amount0,
        uint256 amount1
    ) external nonReentrant {
        require(token0 != token1, "Same token");
        require(amount0 > 0 && amount1 > 0, "Invalid amounts");
        
        bytes32 poolKey = getPoolKey(token0, token1);
        LiquidityPool storage pool = pools[poolKey];
        
        IERC20(token0).transferFrom(msg.sender, address(this), amount0);
        IERC20(token1).transferFrom(msg.sender, address(this), amount1);
        
        uint256 liquidity;
        if (pool.totalLiquidity == 0) {
            liquidity = sqrt(amount0 * amount1);
        } else {
            liquidity = min(
                (amount0 * pool.totalLiquidity) / pool.token0Reserve,
                (amount1 * pool.totalLiquidity) / pool.token1Reserve
            );
        }
        
        pool.token0Reserve += amount0;
        pool.token1Reserve += amount1;
        pool.totalLiquidity += liquidity;
        pool.liquidityBalance[msg.sender] += liquidity;
        
        if (!isLPHolder[msg.sender] && totalLPValue[msg.sender] == 0) {
            lpHolders.push(msg.sender);
            isLPHolder[msg.sender] = true;
        }
        
        // Update LP value tracking (simplified - assume USDT value)
        uint256 lpValue = token1 == address(usdtToken) ? amount1 : amount0;
        totalLPValue[msg.sender] += lpValue;
        totalLPValueAll += lpValue;
        
        emit LiquidityAdded(msg.sender, token0, token1, amount0, amount1);
    }
    
    function removeLiquidity(
        address token0,
        address token1,
        uint256 liquidity
    ) external nonReentrant {
        bytes32 poolKey = getPoolKey(token0, token1);
        LiquidityPool storage pool = pools[poolKey];
        
        require(pool.liquidityBalance[msg.sender] >= liquidity, "Insufficient liquidity");
        
        uint256 amount0 = (liquidity * pool.token0Reserve) / pool.totalLiquidity;
        uint256 amount1 = (liquidity * pool.token1Reserve) / pool.totalLiquidity;
        
        pool.liquidityBalance[msg.sender] -= liquidity;
        pool.totalLiquidity -= liquidity;
        pool.token0Reserve -= amount0;
        pool.token1Reserve -= amount1;
        
        uint256 lpValueRemoved = token1 == address(usdtToken) ? amount1 : amount0;
        if (totalLPValue[msg.sender] >= lpValueRemoved) {
            totalLPValue[msg.sender] -= lpValueRemoved;
            totalLPValueAll -= lpValueRemoved;
        }
        
        IERC20(token0).transfer(msg.sender, amount0);
        IERC20(token1).transfer(msg.sender, amount1);
        
        emit LiquidityRemoved(msg.sender, token0, token1, amount0, amount1);
    }
    
    function swap(
        address tokenIn,
        address tokenOut,
        uint256 amountIn
    ) external nonReentrant {
        require(tokenIn != tokenOut, "Same token");
        require(amountIn > 0, "Invalid amount");
        
        bytes32 poolKey = getPoolKey(tokenIn, tokenOut);
        LiquidityPool storage pool = pools[poolKey];
        require(pool.totalLiquidity > 0, "Pool not exists");
        
        IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        
        uint256 amountOut = getAmountOut(amountIn, tokenIn, tokenOut);
        IERC20(tokenOut).transfer(msg.sender, amountOut);
        
        // Update reserves
        if (tokenIn < tokenOut) {
            pool.token0Reserve += amountIn;
            pool.token1Reserve -= amountOut;
        } else {
            pool.token1Reserve += amountIn;
            pool.token0Reserve -= amountOut;
        }
        
        // Distribute swap rewards
        distributeSwapRewards(tokenIn, tokenOut);
        
        emit Swap(msg.sender, tokenIn, tokenOut, amountIn, amountOut);
    }
    
    function distributeSwapRewards(address tokenIn, address tokenOut) internal {
        // Give swap reward to user
        uint256 userReward = SWAP_REWARD;
        if (tokenIn == address(txRateToken) || tokenOut == address(txRateToken)) {
            userReward += TXRATE_PAIR_BONUS;
        }
        
        txRateToken.transfer(msg.sender, userReward);
        emit SwapRewardDistributed(msg.sender, userReward);
        
        // Distribute LP rewards
        distributeLPRewards();
    }
    
    function distributeLPRewards() internal {
        if (totalLPValueAll == 0 || lpHolders.length == 0) return;
        
        // Distribute 500 TxRate tokens proportionally to all LP holders
        for (uint256 i = 0; i < lpHolders.length; i++) {
            address lpHolder = lpHolders[i];
            uint256 lpValue = totalLPValue[lpHolder];
            
            if (lpValue > 0) {
                // Calculate proportional reward based on LP value
                uint256 reward = (LP_REWARD_POOL * lpValue) / totalLPValueAll;
                
                if (reward > 0) {
                    txRateToken.transfer(lpHolder, reward);
                    emit LPRewardDistributed(lpHolder, reward);
                }
            }
        }
    }
    
    function getPoolReserves(address token0, address token1) external view returns (uint256, uint256) {
        bytes32 poolKey = getPoolKey(token0, token1);
        LiquidityPool storage pool = pools[poolKey];
        return (pool.token0Reserve, pool.token1Reserve);
    }
    
    function getUserLiquidity(address token0, address token1, address user) external view returns (uint256) {
        bytes32 poolKey = getPoolKey(token0, token1);
        return pools[poolKey].liquidityBalance[user];
    }
    
    function getLPHoldersCount() external view returns (uint256) {
        return lpHolders.length;
    }
    
    function getLPHolder(uint256 index) external view returns (address) {
        require(index < lpHolders.length, "Index out of bounds");
        return lpHolders[index];
    }
    
    // Helper functions
    function sqrt(uint256 x) internal pure returns (uint256) {
        if (x == 0) return 0;
        uint256 z = (x + 1) / 2;
        uint256 y = x;
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
        return y;
    }
    
    function min(uint256 a, uint256 b) internal pure returns (uint256) {
        return a < b ? a : b;
    }
    
    function getAmountOut(uint256 amountIn, address tokenIn, address tokenOut) public view returns (uint256) {
        bytes32 poolKey = getPoolKey(tokenIn, tokenOut);
        LiquidityPool storage pool = pools[poolKey];
        
        uint256 reserveIn;
        uint256 reserveOut;
        
        if (tokenIn < tokenOut) {
            reserveIn = pool.token0Reserve;
            reserveOut = pool.token1Reserve;
        } else {
            reserveIn = pool.token1Reserve;
            reserveOut = pool.token0Reserve;
        }
        
        require(reserveIn > 0 && reserveOut > 0, "Insufficient liquidity");
        
        uint256 amountInWithFee = amountIn * 997; // 0.3% fee
        uint256 numerator = amountInWithFee * reserveOut;
        uint256 denominator = (reserveIn * 1000) + amountInWithFee;
        
        return numerator / denominator;
    }
}
