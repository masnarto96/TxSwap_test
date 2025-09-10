"use client"

import { useState, useEffect } from "react"
import { ethers } from "ethers"
import { CONTRACTS, TOKEN_INFO } from "@/lib/web3-config"
import { TXSWAP_DEX_ABI, TXRATE_TOKEN_ABI } from "@/lib/contract-abis"

interface Transaction {
  id: string
  type: "Swap" | "Airdrop" | "Add LP" | "Remove LP" | "Presale" | "Referral"
  from: string
  to: string
  reward: string
  timestamp: number
  hash: string
  blockNumber: number
}

interface LPPosition {
  pair: string
  token0: keyof typeof TOKEN_INFO
  token1: keyof typeof TOKEN_INFO
  liquidity: string
  share: string
  earned: string
  apr: string
}

export function useProfile(signer: ethers.JsonRpcSigner | null, account: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [lpPositions, setLPPositions] = useState<LPPosition[]>([])
  const [totalRewards, setTotalRewards] = useState({
    swap: "0",
    referral: "0",
    lp: "0",
    total: "0",
  })
  const [isLoading, setIsLoading] = useState(false)

  const fetchTransactionHistory = async () => {
    if (!signer || !account) return

    try {
      const provider = signer.provider
      const currentBlock = await provider.getBlockNumber()
      const fromBlock = Math.max(0, currentBlock - 10000) // Last ~10k blocks

      // Fetch DEX events
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, provider)
      const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, provider)

      const [swapEvents, airdropEvents, liquidityEvents, rewardEvents] = await Promise.all([
        dexContract.queryFilter(dexContract.filters.Swap(account), fromBlock),
        tokenContract.queryFilter(tokenContract.filters.AirdropClaimed(account), fromBlock),
        dexContract.queryFilter(dexContract.filters.LiquidityAdded(account), fromBlock),
        dexContract.queryFilter(dexContract.filters.SwapRewardDistributed(account), fromBlock),
      ])

      const allTransactions: Transaction[] = []

      // Process swap events
      for (const event of swapEvents) {
        const block = await provider.getBlock(event.blockNumber)
        allTransactions.push({
          id: `swap-${event.transactionHash}-${event.logIndex}`,
          type: "Swap",
          from: `${ethers.formatEther(event.args.amountIn)} ${getTokenSymbol(event.args.tokenIn)}`,
          to: `${ethers.formatEther(event.args.amountOut)} ${getTokenSymbol(event.args.tokenOut)}`,
          reward: "+50 TxRate",
          timestamp: block?.timestamp || 0,
          hash: event.transactionHash,
          blockNumber: event.blockNumber,
        })
      }

      // Process airdrop events
      for (const event of airdropEvents) {
        const block = await provider.getBlock(event.blockNumber)
        const hasReferrer = event.args.referrer !== ethers.ZeroAddress
        allTransactions.push({
          id: `airdrop-${event.transactionHash}-${event.logIndex}`,
          type: "Airdrop",
          from: "-",
          to: `${ethers.formatEther(event.args.amount)} TxRate`,
          reward: hasReferrer ? "+150 TxRate" : "+0 TxRate",
          timestamp: block?.timestamp || 0,
          hash: event.transactionHash,
          blockNumber: event.blockNumber,
        })
      }

      // Process liquidity events
      for (const event of liquidityEvents) {
        const block = await provider.getBlock(event.blockNumber)
        allTransactions.push({
          id: `lp-${event.transactionHash}-${event.logIndex}`,
          type: "Add LP",
          from: `${ethers.formatEther(event.args.amount0)} ${getTokenSymbol(event.args.token0)} + ${ethers.formatEther(event.args.amount1)} ${getTokenSymbol(event.args.token1)}`,
          to: "LP Tokens",
          reward: "+0 TxRate",
          timestamp: block?.timestamp || 0,
          hash: event.transactionHash,
          blockNumber: event.blockNumber,
        })
      }

      // Sort by timestamp (newest first)
      allTransactions.sort((a, b) => b.timestamp - a.timestamp)
      setTransactions(allTransactions.slice(0, 20)) // Keep last 20 transactions
    } catch (error) {
      console.error("Error fetching transaction history:", error)
    }
  }

  const fetchLPPositions = async () => {
    if (!signer || !account) return

    try {
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)

      const pools = [
        { pair: "TxRate/USDT", token0: "TxRate" as const, token1: "USDT" as const, apr: "45.2%" },
        { pair: "WxETH/USDT", token0: "WxETH" as const, token1: "USDT" as const, apr: "32.8%" },
        { pair: "TxRate/WxETH", token0: "TxRate" as const, token1: "WxETH" as const, apr: "52.1%" },
      ]

      const positions: LPPosition[] = []

      for (const pool of pools) {
        try {
          const token0Info = TOKEN_INFO[pool.token0]
          const token1Info = TOKEN_INFO[pool.token1]

          const [userLiquidity, reserves] = await Promise.all([
            dexContract.getUserLiquidity(token0Info.address, token1Info.address, account),
            dexContract.getPoolReserves(token0Info.address, token1Info.address),
          ])

          if (Number(ethers.formatEther(userLiquidity)) > 0) {
            const liquidityValue = Number(ethers.formatEther(userLiquidity)) * 100 // Mock calculation
            positions.push({
              pair: pool.pair,
              token0: pool.token0,
              token1: pool.token1,
              liquidity: `$${liquidityValue.toFixed(2)}`,
              share: "0.15%", // Mock share
              earned: `${Math.floor(liquidityValue * 0.1)} TxRate`, // Mock earned rewards
              apr: pool.apr,
            })
          }
        } catch (error) {
          console.error(`Error fetching LP position for ${pool.pair}:`, error)
        }
      }

      setLPPositions(positions)
    } catch (error) {
      console.error("Error fetching LP positions:", error)
    }
  }

  const calculateTotalRewards = async () => {
    if (!signer || !account) return

    try {
      // Calculate rewards from transaction history and other sources
      let swapRewards = 0
      let referralRewards = 0
      let lpRewards = 0

      // Count swap rewards from transactions
      transactions.forEach((tx) => {
        if (tx.type === "Swap") {
          const rewardMatch = tx.reward.match(/\+(\d+)/)
          if (rewardMatch) {
            swapRewards += Number.parseInt(rewardMatch[1])
          }
        }
      })

      // Get referral balance from contract
      try {
        const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, signer)
        const referralBalance = await tokenContract.getReferralBalance(account)
        referralRewards = Number(ethers.formatEther(referralBalance))
      } catch (error) {
        console.error("Error getting referral balance:", error)
      }

      // Calculate LP rewards (mock calculation)
      lpPositions.forEach((position) => {
        const earnedMatch = position.earned.match(/(\d+)/)
        if (earnedMatch) {
          lpRewards += Number.parseInt(earnedMatch[1])
        }
      })

      const total = swapRewards + referralRewards + lpRewards

      setTotalRewards({
        swap: swapRewards.toString(),
        referral: referralRewards.toString(),
        lp: lpRewards.toString(),
        total: total.toString(),
      })
    } catch (error) {
      console.error("Error calculating total rewards:", error)
    }
  }

  const getTokenSymbol = (address: string): string => {
    for (const [symbol, info] of Object.entries(TOKEN_INFO)) {
      if (info.address.toLowerCase() === address.toLowerCase()) {
        return symbol
      }
    }
    return "Unknown"
  }

  const formatTimeAgo = (timestamp: number): string => {
    const now = Math.floor(Date.now() / 1000)
    const diff = now - timestamp

    if (diff < 60) return "Just now"
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`
    return `${Math.floor(diff / 86400)} days ago`
  }

  const loadProfileData = async () => {
    if (!signer || !account) return

    setIsLoading(true)
    try {
      await Promise.all([fetchTransactionHistory(), fetchLPPositions()])
      await calculateTotalRewards()
    } catch (error) {
      console.error("Error loading profile data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadProfileData()
  }, [signer, account])

  useEffect(() => {
    if (transactions.length > 0 || lpPositions.length > 0) {
      calculateTotalRewards()
    }
  }, [transactions, lpPositions])

  return {
    transactions,
    lpPositions,
    totalRewards,
    isLoading,
    formatTimeAgo,
    refetch: loadProfileData,
  }
}
