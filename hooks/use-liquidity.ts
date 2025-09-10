"use client"

import { useState } from "react"
import { ethers } from "ethers"
import { CONTRACTS, TOKEN_INFO } from "@/lib/web3-config"
import { TXSWAP_DEX_ABI, ERC20_ABI } from "@/lib/contract-abis"
import { useToast } from "@/hooks/use-toast"

export function useLiquidity(signer: ethers.JsonRpcSigner | null) {
  const [isAddingLiquidity, setIsAddingLiquidity] = useState(false)
  const [isRemovingLiquidity, setIsRemovingLiquidity] = useState(false)
  const { toast } = useToast()

  const getPoolReserves = async (
    token0: keyof typeof TOKEN_INFO,
    token1: keyof typeof TOKEN_INFO,
  ): Promise<{ reserve0: string; reserve1: string } | null> => {
    if (!signer) return null

    try {
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const token0Info = TOKEN_INFO[token0]
      const token1Info = TOKEN_INFO[token1]

      const [reserve0Wei, reserve1Wei] = await dexContract.getPoolReserves(token0Info.address, token1Info.address)

      return {
        reserve0: ethers.formatUnits(reserve0Wei, token0Info.decimals),
        reserve1: ethers.formatUnits(reserve1Wei, token1Info.decimals),
      }
    } catch (error) {
      console.error("Error getting pool reserves:", error)
      return null
    }
  }

  const getUserLiquidity = async (
    token0: keyof typeof TOKEN_INFO,
    token1: keyof typeof TOKEN_INFO,
    account: string,
  ): Promise<string> => {
    if (!signer || !account) return "0"

    try {
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const token0Info = TOKEN_INFO[token0]
      const token1Info = TOKEN_INFO[token1]

      const liquidityWei = await dexContract.getUserLiquidity(token0Info.address, token1Info.address, account)
      return ethers.formatEther(liquidityWei) // LP tokens are 18 decimals
    } catch (error) {
      console.error("Error getting user liquidity:", error)
      return "0"
    }
  }

  const approveTokens = async (
    token0: keyof typeof TOKEN_INFO,
    token1: keyof typeof TOKEN_INFO,
    amount0: string,
    amount1: string,
  ): Promise<boolean> => {
    if (!signer) return false

    try {
      const token0Info = TOKEN_INFO[token0]
      const token1Info = TOKEN_INFO[token1]

      // Approve token0 if not ETH
      if (token0 !== "WxETH") {
        const token0Contract = new ethers.Contract(token0Info.address, ERC20_ABI, signer)
        const amount0Wei = ethers.parseUnits(amount0, token0Info.decimals)
        const tx0 = await token0Contract.approve(CONTRACTS.TXSWAP_DEX, amount0Wei)
        await tx0.wait()
      }

      // Approve token1 if not ETH
      if (token1 !== "WxETH") {
        const token1Contract = new ethers.Contract(token1Info.address, ERC20_ABI, signer)
        const amount1Wei = ethers.parseUnits(amount1, token1Info.decimals)
        const tx1 = await token1Contract.approve(CONTRACTS.TXSWAP_DEX, amount1Wei)
        await tx1.wait()
      }

      toast({
        title: "Tokens Approved",
        description: "Tokens approved for liquidity provision",
      })

      return true
    } catch (error) {
      console.error("Error approving tokens:", error)
      toast({
        title: "Approval Failed",
        description: "Failed to approve tokens",
        variant: "destructive",
      })
      return false
    }
  }

  const addLiquidity = async (
    token0: keyof typeof TOKEN_INFO,
    token1: keyof typeof TOKEN_INFO,
    amount0: string,
    amount1: string,
  ): Promise<boolean> => {
    if (!signer || !amount0 || !amount1) return false

    setIsAddingLiquidity(true)
    try {
      const token0Info = TOKEN_INFO[token0]
      const token1Info = TOKEN_INFO[token1]

      // Approve tokens first
      const approved = await approveTokens(token0, token1, amount0, amount1)
      if (!approved) return false

      // Add liquidity
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const amount0Wei = ethers.parseUnits(amount0, token0Info.decimals)
      const amount1Wei = ethers.parseUnits(amount1, token1Info.decimals)

      const tx = await dexContract.addLiquidity(token0Info.address, token1Info.address, amount0Wei, amount1Wei)

      toast({
        title: "Liquidity Addition Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      await tx.wait()

      toast({
        title: "Liquidity Added Successfully!",
        description: `Added ${amount0} ${token0} and ${amount1} ${token1} to the pool`,
      })

      return true
    } catch (error) {
      console.error("Error adding liquidity:", error)
      toast({
        title: "Liquidity Addition Failed",
        description: "Failed to add liquidity to the pool",
        variant: "destructive",
      })
      return false
    } finally {
      setIsAddingLiquidity(false)
    }
  }

  const removeLiquidity = async (
    token0: keyof typeof TOKEN_INFO,
    token1: keyof typeof TOKEN_INFO,
    liquidityAmount: string,
  ): Promise<boolean> => {
    if (!signer || !liquidityAmount) return false

    setIsRemovingLiquidity(true)
    try {
      const token0Info = TOKEN_INFO[token0]
      const token1Info = TOKEN_INFO[token1]

      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const liquidityWei = ethers.parseEther(liquidityAmount) // LP tokens are 18 decimals

      const tx = await dexContract.removeLiquidity(token0Info.address, token1Info.address, liquidityWei)

      toast({
        title: "Liquidity Removal Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      await tx.wait()

      toast({
        title: "Liquidity Removed Successfully!",
        description: `Removed liquidity from ${token0}/${token1} pool`,
      })

      return true
    } catch (error) {
      console.error("Error removing liquidity:", error)
      toast({
        title: "Liquidity Removal Failed",
        description: "Failed to remove liquidity from the pool",
        variant: "destructive",
      })
      return false
    } finally {
      setIsRemovingLiquidity(false)
    }
  }

  const calculateLiquidityValue = (
    userLiquidity: string,
    totalLiquidity: string,
    reserve0: string,
    reserve1: string,
  ): { amount0: string; amount1: string } => {
    if (!userLiquidity || !totalLiquidity || Number(totalLiquidity) === 0) {
      return { amount0: "0", amount1: "0" }
    }

    const share = Number(userLiquidity) / Number(totalLiquidity)
    const amount0 = (Number(reserve0) * share).toFixed(6)
    const amount1 = (Number(reserve1) * share).toFixed(6)

    return { amount0, amount1 }
  }

  return {
    getPoolReserves,
    getUserLiquidity,
    addLiquidity,
    removeLiquidity,
    calculateLiquidityValue,
    isAddingLiquidity,
    isRemovingLiquidity,
  }
}
