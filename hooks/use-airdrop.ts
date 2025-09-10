"use client"

import { useState, useEffect, useCallback } from "react"
import { ethers } from "ethers"
import { CONTRACTS } from "@/lib/web3-config"
import { TXRATE_TOKEN_ABI } from "@/lib/contract-abis"
import { useToast } from "@/hooks/use-toast"

export function useAirdrop(signer: ethers.JsonRpcSigner | null) {
  const [isClaimingAirdrop, setIsClaimingAirdrop] = useState(false)
  const [isClaimingReferral, setIsClaimingReferral] = useState(false)
  const [airdropStats, setAirdropStats] = useState({
    totalClaimed: "0",
    remainingTokens: "0",
    totalClaimers: "0",
  })
  const { toast } = useToast()

  const fetchAirdropStats = useCallback(async () => {
    if (!signer) return

    try {
      const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, signer)

      const [totalClaimed, airdropPool, totalClaimers] = await Promise.all([
        tokenContract.totalAirdropClaimed(),
        tokenContract.AIRDROP_POOL(),
        tokenContract.totalAirdropClaimers(),
      ])

      const remaining = airdropPool - totalClaimed

      setAirdropStats({
        totalClaimed: ethers.formatEther(totalClaimed),
        remainingTokens: ethers.formatEther(remaining),
        totalClaimers: totalClaimers.toString(),
      })
    } catch (error) {
      console.error("Error fetching airdrop stats:", error)
    }
  }, [signer])

  useEffect(() => {
    if (!signer) return

    fetchAirdropStats()
    const interval = setInterval(fetchAirdropStats, 15000)

    return () => clearInterval(interval)
  }, [fetchAirdropStats])

  const getAirdropInfo = async (account: string) => {
    if (!signer || !account) return null

    try {
      const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, signer)

      const [hasClaimedAirdrop, referralBalance, airdropActive, claimFee, airdropAmount] = await Promise.all([
        tokenContract.hasClaimedAirdrop(account),
        tokenContract.getReferralBalance(account),
        tokenContract.airdropActive(),
        tokenContract.CLAIM_FEE(),
        tokenContract.AIRDROP_AMOUNT(),
      ])

      return {
        hasClaimedAirdrop,
        referralBalance: ethers.formatEther(referralBalance),
        airdropActive,
        claimFee: ethers.formatEther(claimFee),
        airdropAmount: ethers.formatEther(airdropAmount),
      }
    } catch (error) {
      console.error("Error getting airdrop info:", error)
      return null
    }
  }

  const claimAirdrop = async (account: string, referrerAddress?: string): Promise<boolean> => {
    if (!signer || !account) return false

    setIsClaimingAirdrop(true)
    try {
      const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, signer)

      // Get claim fee
      const claimFee = await tokenContract.CLAIM_FEE()

      // Validate referrer if provided
      let validReferrer = ethers.ZeroAddress
      if (referrerAddress && ethers.isAddress(referrerAddress) && referrerAddress !== account) {
        const referrerHasClaimed = await tokenContract.hasClaimedAirdrop(referrerAddress)
        if (referrerHasClaimed) {
          validReferrer = referrerAddress
        } else {
          toast({
            title: "Invalid Referrer",
            description: "Referrer must have claimed airdrop previously",
            variant: "destructive",
          })
        }
      }

      // Execute claim
      const tx = await tokenContract.claimAirdrop(validReferrer, {
        value: claimFee,
      })

      toast({
        title: "Airdrop Claim Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      const receipt = await tx.wait()

      // Parse events to get actual amounts
      const claimEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = tokenContract.interface.parseLog(log)
          return parsed?.name === "AirdropClaimed"
        } catch {
          return false
        }
      })

      let claimedAmount = "3,500"
      if (claimEvent) {
        const parsed = tokenContract.interface.parseLog(claimEvent)
        claimedAmount = ethers.formatEther(parsed?.args.amount || "0")
      }

      toast({
        title: "Airdrop Claimed Successfully!",
        description: `Claimed ${claimedAmount} TxRate tokens${validReferrer !== ethers.ZeroAddress ? " with referral bonus" : ""}`,
      })

      fetchAirdropStats()
      return true
    } catch (error: any) {
      console.error("Error claiming airdrop:", error)

      let errorMessage = "Failed to claim airdrop"
      if (error.message?.includes("Already claimed")) {
        errorMessage = "You have already claimed your airdrop"
      } else if (error.message?.includes("Airdrop not active")) {
        errorMessage = "Airdrop is not currently active"
      } else if (error.message?.includes("Insufficient fee")) {
        errorMessage = "Insufficient ETH for claim fee"
      } else if (error.message?.includes("Airdrop exhausted")) {
        errorMessage = "Airdrop allocation has been exhausted"
      }

      toast({
        title: "Airdrop Claim Failed",
        description: errorMessage,
        variant: "destructive",
      })
      return false
    } finally {
      setIsClaimingAirdrop(false)
    }
  }

  const claimReferralReward = async (): Promise<boolean> => {
    if (!signer) return false

    setIsClaimingReferral(true)
    try {
      const tokenContract = new ethers.Contract(CONTRACTS.TXRATE_TOKEN, TXRATE_TOKEN_ABI, signer)

      const tx = await tokenContract.claimReferralReward()

      toast({
        title: "Referral Claim Initiated",
        description: "Transaction submitted, waiting for confirmation...",
      })

      await tx.wait()

      toast({
        title: "Referral Rewards Claimed!",
        description: "Successfully claimed your referral rewards",
      })

      return true
    } catch (error: any) {
      console.error("Error claiming referral reward:", error)

      let errorMessage = "Failed to claim referral rewards"
      if (error.message?.includes("No referral balance")) {
        errorMessage = "No referral rewards available to claim"
      }

      toast({
        title: "Referral Claim Failed",
        description: errorMessage,
        variant: "destructive",
      })
      return false
    } finally {
      setIsClaimingReferral(false)
    }
  }

  const generateReferralCode = (address: string): string => {
    if (!address) return ""
    // Generate a simple referral code from address
    return `TxSwap_${address.slice(2, 8).toUpperCase()}`
  }

  const parseReferralCode = (code: string): string => {
    // This would typically involve a backend lookup
    // For demo purposes, we'll return a mock address
    if (code.startsWith("TxSwap_")) {
      return "0x742d35Cc6634C0532925a3b8D4C9db96590b5b8C" // Mock address
    }
    return ""
  }

  return {
    getAirdropInfo,
    claimAirdrop,
    claimReferralReward,
    generateReferralCode,
    parseReferralCode,
    isClaimingAirdrop,
    isClaimingReferral,
    airdropStats, // Added airdrop statistics to return
    refreshStats: fetchAirdropStats, // Added manual refresh function
  }
}
