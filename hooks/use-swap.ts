"use client"

import { useState } from "react"
import { ethers } from "ethers"
import { CONTRACTS, TOKEN_INFO } from "@/lib/web3-config"
import { TXSWAP_DEX_ABI, ERC20_ABI } from "@/lib/contract-abis"
import { useToast } from "@/hooks/use-toast"

export function useSwap(signer: ethers.JsonRpcSigner | null) {
  const [isSwapping, setIsSwapping] = useState(false)
  const { toast } = useToast()

  const getAmountOut = async (
    amountIn: string,
    tokenIn: keyof typeof TOKEN_INFO,
    tokenOut: keyof typeof TOKEN_INFO,
  ): Promise<string> => {
    if (!signer || !amountIn || amountIn === "0") return "0"

    try {
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const tokenInInfo = TOKEN_INFO[tokenIn]
      const tokenOutInfo = TOKEN_INFO[tokenOut]

      const amountInWei = ethers.parseUnits(amountIn, tokenInInfo.decimals)
      const amountOutWei = await dexContract.getAmountOut(amountInWei, tokenInInfo.address, tokenOutInfo.address)

      return ethers.formatUnits(amountOutWei, tokenOutInfo.decimals)
    } catch (error) {
      console.error("Error getting amount out:", error)
      return "0"
    }
  }

  const approveToken = async (tokenSymbol: keyof typeof TOKEN_INFO, amount: string): Promise<boolean> => {
    if (!signer) return false

    try {
      const tokenInfo = TOKEN_INFO[tokenSymbol]
      const tokenContract = new ethers.Contract(tokenInfo.address, ERC20_ABI, signer)
      const amountWei = ethers.parseUnits(amount, tokenInfo.decimals)

      const tx = await tokenContract.approve(CONTRACTS.TXSWAP_DEX, amountWei)
      await tx.wait()

      toast({
        title: "Approval Successful",
        description: `${tokenSymbol} approved for swapping`,
      })

      return true
    } catch (error) {
      console.error("Error approving token:", error)
      toast({
        title: "Approval Failed",
        description: "Failed to approve token for swapping",
        variant: "destructive",
      })
      return false
    }
  }

  const checkAllowance = async (
    tokenSymbol: keyof typeof TOKEN_INFO,
    amount: string,
    account: string,
  ): Promise<boolean> => {
    if (!signer) return false

    try {
      const tokenInfo = TOKEN_INFO[tokenSymbol]
      const tokenContract = new ethers.Contract(tokenInfo.address, ERC20_ABI, signer)
      const amountWei = ethers.parseUnits(amount, tokenInfo.decimals)

      const allowance = await tokenContract.allowance(account, CONTRACTS.TXSWAP_DEX)
      return allowance >= amountWei
    } catch (error) {
      console.error("Error checking allowance:", error)
      return false
    }
  }

  const executeSwap = async (
    tokenIn: keyof typeof TOKEN_INFO,
    tokenOut: keyof typeof TOKEN_INFO,
    amountIn: string,
    account: string,
  ): Promise<boolean> => {
    if (!signer || !amountIn || amountIn === "0") return false

    setIsSwapping(true)
    try {
      const tokenInInfo = TOKEN_INFO[tokenIn]
      const tokenOutInfo = TOKEN_INFO[tokenOut]

      // Check and approve if needed (skip for ETH)
      if (tokenIn !== "WxETH") {
        const hasAllowance = await checkAllowance(tokenIn, amountIn, account)
        if (!hasAllowance) {
          const approved = await approveToken(tokenIn, amountIn)
          if (!approved) return false
        }
      }

      // Execute swap
      const dexContract = new ethers.Contract(CONTRACTS.TXSWAP_DEX, TXSWAP_DEX_ABI, signer)
      const amountInWei = ethers.parseUnits(amountIn, tokenInInfo.decimals)

      const tx = await dexContract.swap(tokenInInfo.address, tokenOutInfo.address, amountInWei)

      toast({
        title: "Swap Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      await tx.wait()

      toast({
        title: "Swap Successful!",
        description: `Swapped ${amountIn} ${tokenIn} for ${tokenOut}`,
      })

      return true
    } catch (error) {
      console.error("Error executing swap:", error)
      toast({
        title: "Swap Failed",
        description: "Failed to execute swap transaction",
        variant: "destructive",
      })
      return false
    } finally {
      setIsSwapping(false)
    }
  }

  return {
    getAmountOut,
    executeSwap,
    isSwapping,
  }
}
