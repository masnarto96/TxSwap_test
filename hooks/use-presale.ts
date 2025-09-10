"use client"

import { useState } from "react"
import { ethers } from "ethers"
import { CONTRACTS, TOKEN_INFO } from "@/lib/web3-config"
import { PRESALE_ABI, ERC20_ABI } from "@/lib/contract-abis"
import { useToast } from "@/hooks/use-toast"

export function usePresale(signer: ethers.JsonRpcSigner | null) {
  const [isBuyingWithETH, setIsBuyingWithETH] = useState(false)
  const [isBuyingWithUSDT, setIsBuyingWithUSDT] = useState(false)
  const { toast } = useToast()

  const getPresaleInfo = async () => {
    if (!signer) return null

    try {
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)

      const [tokensSold, presaleActive, ethPrice] = await Promise.all([
        presaleContract.tokensSold(),
        presaleContract.presaleActive(),
        presaleContract.getETHPrice(),
      ])

      return {
        tokensSold: ethers.formatEther(tokensSold),
        presaleActive,
        ethPrice: ethers.formatEther(ethPrice),
      }
    } catch (error) {
      console.error("Error getting presale info:", error)
      return null
    }
  }

  const getUserPurchases = async (account: string) => {
    if (!signer || !account) return "0"

    try {
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)
      const purchases = await presaleContract.purchases(account)
      return ethers.formatEther(purchases)
    } catch (error) {
      console.error("Error getting user purchases:", error)
      return "0"
    }
  }

  const getTokenAmountForETH = async (ethAmount: string): Promise<string> => {
    if (!signer || !ethAmount || ethAmount === "0") return "0"

    try {
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)
      const ethAmountWei = ethers.parseEther(ethAmount)
      const tokenAmountWei = await presaleContract.getTokenAmountForETH(ethAmountWei)
      return ethers.formatEther(tokenAmountWei)
    } catch (error) {
      console.error("Error calculating token amount for ETH:", error)
      return "0"
    }
  }

  const getTokenAmountForUSDT = async (usdtAmount: string): Promise<string> => {
    if (!signer || !usdtAmount || usdtAmount === "0") return "0"

    try {
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)
      const usdtAmountWei = ethers.parseUnits(usdtAmount, TOKEN_INFO.USDT.decimals)
      const tokenAmountWei = await presaleContract.getTokenAmountForUSDT(usdtAmountWei)
      return ethers.formatEther(tokenAmountWei)
    } catch (error) {
      console.error("Error calculating token amount for USDT:", error)
      return "0"
    }
  }

  const buyWithETH = async (ethAmount: string): Promise<boolean> => {
    if (!signer || !ethAmount || ethAmount === "0") return false

    setIsBuyingWithETH(true)
    try {
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)
      const ethAmountWei = ethers.parseEther(ethAmount)

      const tx = await presaleContract.buyWithETH({
        value: ethAmountWei,
      })

      toast({
        title: "Purchase Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      const receipt = await tx.wait()

      // Parse events to get purchase details
      const purchaseEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = presaleContract.interface.parseLog(log)
          return parsed?.name === "TokensPurchased"
        } catch {
          return false
        }
      })

      let tokenAmount = "0"
      if (purchaseEvent) {
        const parsed = presaleContract.interface.parseLog(purchaseEvent)
        tokenAmount = ethers.formatEther(parsed?.args.amount || "0")
      }

      toast({
        title: "Purchase Successful!",
        description: `Purchased ${Number(tokenAmount).toLocaleString()} TxRate tokens with ${ethAmount} ETH`,
      })

      return true
    } catch (error: any) {
      console.error("Error buying with ETH:", error)

      let errorMessage = "Failed to purchase tokens with ETH"
      if (error.message?.includes("Presale not active")) {
        errorMessage = "Presale is not currently active"
      } else if (error.message?.includes("Exceeds allocation")) {
        errorMessage = "Purchase would exceed presale allocation"
      } else if (error.message?.includes("insufficient funds")) {
        errorMessage = "Insufficient ETH balance"
      }

      toast({
        title: "Purchase Failed",
        description: errorMessage,
        variant: "destructive",
      })
      return false
    } finally {
      setIsBuyingWithETH(false)
    }
  }

  const buyWithUSDT = async (usdtAmount: string, account: string): Promise<boolean> => {
    if (!signer || !usdtAmount || usdtAmount === "0" || !account) return false

    setIsBuyingWithUSDT(true)
    try {
      const usdtContract = new ethers.Contract(TOKEN_INFO.USDT.address, ERC20_ABI, signer)
      const presaleContract = new ethers.Contract(CONTRACTS.PRESALE, PRESALE_ABI, signer)
      const usdtAmountWei = ethers.parseUnits(usdtAmount, TOKEN_INFO.USDT.decimals)

      // Check allowance
      const allowance = await usdtContract.allowance(account, CONTRACTS.PRESALE)
      if (allowance < usdtAmountWei) {
        // Approve USDT
        const approveTx = await usdtContract.approve(CONTRACTS.PRESALE, usdtAmountWei)
        await approveTx.wait()

        toast({
          title: "USDT Approved",
          description: "USDT approved for presale purchase",
        })
      }

      // Execute purchase
      const tx = await presaleContract.buyWithUSDT(usdtAmountWei)

      toast({
        title: "Purchase Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      const receipt = await tx.wait()

      // Parse events to get purchase details
      const purchaseEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = presaleContract.interface.parseLog(log)
          return parsed?.name === "TokensPurchased"
        } catch {
          return false
        }
      })

      let tokenAmount = "0"
      if (purchaseEvent) {
        const parsed = presaleContract.interface.parseLog(purchaseEvent)
        tokenAmount = ethers.formatEther(parsed?.args.amount || "0")
      }

      toast({
        title: "Purchase Successful!",
        description: `Purchased ${Number(tokenAmount).toLocaleString()} TxRate tokens with ${usdtAmount} USDT`,
      })

      return true
    } catch (error: any) {
      console.error("Error buying with USDT:", error)

      let errorMessage = "Failed to purchase tokens with USDT"
      if (error.message?.includes("Presale not active")) {
        errorMessage = "Presale is not currently active"
      } else if (error.message?.includes("Exceeds allocation")) {
        errorMessage = "Purchase would exceed presale allocation"
      } else if (error.message?.includes("USDT transfer failed")) {
        errorMessage = "Insufficient USDT balance or approval failed"
      }

      toast({
        title: "Purchase Failed",
        description: errorMessage,
        variant: "destructive",
      })
      return false
    } finally {
      setIsBuyingWithUSDT(false)
    }
  }

  return {
    getPresaleInfo,
    getUserPurchases,
    getTokenAmountForETH,
    getTokenAmountForUSDT,
    buyWithETH,
    buyWithUSDT,
    isBuyingWithETH,
    isBuyingWithUSDT,
  }
}
