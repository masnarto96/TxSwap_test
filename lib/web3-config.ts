// Web3 configuration for TxSwap DEX
export const CONTRACTS = {
  // Base Sepolia Testnet addresses
  TXRATE_TOKEN: "0xc20Eb30A9b793d4a4bCd3e44d5e5E19eBa8A24B0",
  WXETH_TOKEN: "0xE2a3D16969Aac9F896B43Af2f23bDCc972eF1fB7",
  USDT_TOKEN: "0xEbFBED854786FCcCD6844350172AB3586983F6e3",
  TXSWAP_DEX: "0xBD030ed7E6485c9a152BFb0E60c6275182e23288",
  PRESALE: "0x062caf6c009A09Ab94555F06137BD378f9F8fd17",
} as const

export const ADMIN_WALLET = "0xF4B35FefF87E488845D7D4e1Ed36a2612Fa9e955" // Owner wallet address

export const CHAIN_CONFIG = {
  chainId: 84532, // Base Sepolia
  chainName: "Base Sepolia",
  rpcUrl: "https://sepolia.base.org",
  blockExplorer: "https://sepolia-explorer.base.org",
  nativeCurrency: {
    name: "ETH",
    symbol: "ETH",
    decimals: 18,
  },
} as const

export const TOKEN_INFO = {
  ETH: {
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18,
    address: "0x0000000000000000000000000000000000000000", // Native ETH
  },
  TxRate: {
    symbol: "TxRate",
    name: "Transaction Rate",
    decimals: 18,
    address: CONTRACTS.TXRATE_TOKEN,
  },
  WxETH: {
    symbol: "WxETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    address: CONTRACTS.WXETH_TOKEN,
  },
  USDT: {
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    address: CONTRACTS.USDT_TOKEN,
  },
} as const
