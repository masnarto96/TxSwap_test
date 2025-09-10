"use client"

import { useState, useEffect, useCallback } from "react"
import { ethers } from "ethers"
import { ERC20_ABI } from "@/lib/contract-abis"
import { TOKEN_INFO } from "@/lib/web3-config"

export function useTokenBalance(
  tokenSymbol: keyof typeof TOKEN_INFO,
  account: string,
  provider: ethers.BrowserProvider | null,
) {
  const [balance, setBalance] = useState("0")
  const [loading, setLoading] = useState(false)

  const fetchBalance = useCallback(async () => {
    if (!account || !provider) return

    setLoading(true)
    try {
      const tokenInfo = TOKEN_INFO[tokenSymbol]

      if (tokenSymbol === "ETH" || tokenInfo.address === "0x0000000000000000000000000000000000000000") {
        // For native ETH
        const balance = await provider.getBalance(account)
        setBalance(ethers.formatEther(balance))
      } else {
        // For ERC20 tokens
        const contract = new ethers.Contract(tokenInfo.address, ERC20_ABI, provider)
        const balance = await contract.balanceOf(account)
        setBalance(ethers.formatUnits(balance, tokenInfo.decimals))
      }
    } catch (error) {
      console.error(`Error fetching ${tokenSymbol} balance:`, error)
      setBalance("0")
    } finally {
      setLoading(false)
    }
  }, [account, provider, tokenSymbol])

  useEffect(() => {
    if (!account || !provider || !tokenSymbol) return

    fetchBalance()

    const interval = setInterval(fetchBalance, 10000)

    return () => clearInterval(interval)
  }, [fetchBalance])

  return { balance, loading, refetch: fetchBalance }
}
