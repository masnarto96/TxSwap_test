// Contract ABIs for TxSwap DEX
export const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",
] as const

export const TXSWAP_DEX_ABI = [
  "function swap(address tokenIn, address tokenOut, uint256 amountIn) external",
  "function getAmountOut(uint256 amountIn, address tokenIn, address tokenOut) view returns (uint256)",
  "function addLiquidity(address token0, address token1, uint256 amount0, uint256 amount1) external",
  "function removeLiquidity(address token0, address token1, uint256 liquidity) external",
  "function getPoolReserves(address token0, address token1) view returns (uint256, uint256)",
  "function getUserLiquidity(address token0, address token1, address user) view returns (uint256)",
  "event Swap(address indexed user, address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut)",
  "event SwapRewardDistributed(address indexed user, uint256 reward)",
] as const

export const TXRATE_TOKEN_ABI = [
  ...ERC20_ABI,
  "function claimAirdrop(address referrer) external payable",
  "function claimReferralReward() external",
  "function getReferralBalance(address user) view returns (uint256)",
  "function hasClaimedAirdrop(address user) view returns (bool)",
  "function referralBalance(address user) view returns (uint256)",
  "function airdropActive() view returns (bool)",
  "function CLAIM_FEE() view returns (uint256)",
  "function AIRDROP_AMOUNT() view returns (uint256)",
  "event AirdropClaimed(address indexed user, uint256 amount, address indexed referrer)",
] as const

export const PRESALE_ABI = [
  "function buyWithUSDT(uint256 usdtAmount) external",
  "function buyWithETH() external payable",
  "function getTokenAmountForETH(uint256 ethAmount) view returns (uint256)",
  "function getTokenAmountForUSDT(uint256 usdtAmount) view returns (uint256)",
  "function getETHPrice() view returns (uint256)",
  "function tokensSold() view returns (uint256)",
  "function presaleActive() view returns (bool)",
  "function purchases(address user) view returns (uint256)",
  "event TokensPurchased(address indexed buyer, uint256 amount, uint256 cost, bool isEth)",
] as const
