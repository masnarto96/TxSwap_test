"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ArrowUpDown, Settings, Info, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useWeb3 } from "@/hooks/use-web3"
import { useTokenBalance } from "@/hooks/use-token-balance"
import { useSwap } from "@/hooks/use-swap"
import type { TOKEN_INFO } from "@/lib/web3-config"
import { ADMIN_WALLET } from "@/lib/web3-config"

const tokens = [
  { symbol: "ETH" as const, name: "Ethereum", icon: "⚡" },
  { symbol: "TxRate" as const, name: "Transaction Rate", icon: "🔄" },
  { symbol: "WxETH" as const, name: "Wrapped Ethereum", icon: "🔗" },
  { symbol: "USDT" as const, name: "Tether USD", icon: "💵" },
]

export default function SwapInterface() {
  const [fromToken, setFromToken] = useState<keyof typeof TOKEN_INFO>("WxETH")
  const [toToken, setToToken] = useState<keyof typeof TOKEN_INFO>("TxRate")
  const [fromAmount, setFromAmount] = useState("")
  const [toAmount, setToAmount] = useState("")
  const [slippage, setSlippage] = useState("0.5")
  const [isCalculating, setIsCalculating] = useState(false)

  const { signer, account, isConnected, connectWallet } = useWeb3()
  const { getAmountOut, executeSwap, isSwapping } = useSwap(signer)

  const { balance: fromBalance, refetch: refetchFromBalance } = useTokenBalance(
    fromToken,
    account,
    signer?.provider || null,
  )
  const { balance: toBalance, refetch: refetchToBalance } = useTokenBalance(toToken, account, signer?.provider || null)

  const handleSwapTokens = () => {
    const tempToken = fromToken
    const tempAmount = fromAmount
    setFromToken(toToken)
    setToToken(tempToken)
    setFromAmount(toAmount)
    setToAmount(tempAmount)
  }

  const calculateOutput = async (input: string) => {
    if (!input || isNaN(Number(input)) || !signer) {
      setToAmount("")
      return
    }

    setIsCalculating(true)
    try {
      const output = await getAmountOut(input, fromToken, toToken)
      setToAmount(output)
    } catch (error) {
      console.error("Error calculating output:", error)
      setToAmount("")
    } finally {
      setIsCalculating(false)
    }
  }

  const handleFromAmountChange = (value: string) => {
    setFromAmount(value)
    calculateOutput(value)
  }

  const handleSwap = async () => {
    if (!isConnected) {
      connectWallet()
      return
    }

    if (!fromAmount || !toAmount || !account) return

    const success = await executeSwap(fromToken, toToken, fromAmount, account)
    if (success) {
      // Refresh balances after successful swap
      refetchFromBalance()
      refetchToBalance()
      setFromAmount("")
      setToAmount("")
    }
  }

  const handleMaxClick = () => {
    if (fromBalance && Number(fromBalance) > 0) {
      // Leave a small amount for gas if it's ETH
      const maxAmount = fromToken === "WxETH" ? Math.max(0, Number(fromBalance) - 0.001).toString() : fromBalance
      handleFromAmountChange(maxAmount)
    }
  }

  useEffect(() => {
    if (fromAmount) {
      calculateOutput(fromAmount)
    }
  }, [fromToken, toToken])

  const isAdmin = account?.toLowerCase() === ADMIN_WALLET.toLowerCase()

  return (
    <div className="max-w-md mx-auto">
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-card-foreground">Swap Tokens</CardTitle>
              <CardDescription>Trade tokens instantly and earn 50 TxRate per swap</CardDescription>
            </div>
            <Button variant="ghost" size="sm">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* From Token */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-card-foreground">From</Label>
            <div className="flex space-x-2">
              <div className="flex-1">
                <Input
                  type="number"
                  placeholder="0.0"
                  value={fromAmount}
                  onChange={(e) => handleFromAmountChange(e.target.value)}
                  className="text-lg font-semibold bg-input border-border text-foreground"
                  disabled={isSwapping}
                />
              </div>
              <Select value={fromToken} onValueChange={(value: keyof typeof TOKEN_INFO) => setFromToken(value)}>
                <SelectTrigger className="w-32 bg-input border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tokens.map((token) => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center space-x-2">
                        <span>{token.icon}</span>
                        <span>{token.symbol}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Balance: {Number(fromBalance).toFixed(6)}</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary"
                onClick={handleMaxClick}
                disabled={!fromBalance || Number(fromBalance) === 0}
              >
                MAX
              </Button>
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSwapTokens}
              className="rounded-full p-2 bg-secondary hover:bg-secondary/80"
              disabled={isSwapping}
            >
              <ArrowUpDown className="w-4 h-4" />
            </Button>
          </div>

          {/* To Token */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-card-foreground">To</Label>
            <div className="flex space-x-2">
              <div className="flex-1 relative">
                <Input
                  type="number"
                  placeholder="0.0"
                  value={toAmount}
                  readOnly
                  className="text-lg font-semibold bg-input border-border text-foreground"
                />
                {isCalculating && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                )}
              </div>
              <Select value={toToken} onValueChange={(value: keyof typeof TOKEN_INFO) => setToToken(value)}>
                <SelectTrigger className="w-32 bg-input border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tokens.map((token) => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center space-x-2">
                        <span>{token.icon}</span>
                        <span>{token.symbol}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">Balance: {Number(toBalance).toFixed(6)}</div>
          </div>

          {/* Swap Details */}
          {fromAmount && toAmount && (
            <div className="space-y-2 p-3 bg-muted rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Rate</span>
                <span className="text-foreground">
                  1 {fromToken} = {(Number(toAmount) / Number(fromAmount)).toFixed(6)} {toToken}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Slippage Tolerance</span>
                <span className="text-foreground">{slippage}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Swap Reward</span>
                <Badge variant="secondary" className="bg-accent text-accent-foreground">
                  +{toToken === "TxRate" || fromToken === "TxRate" ? "100" : "50"} TxRate
                </Badge>
              </div>
            </div>
          )}

          {/* Reward Info */}
          {!isAdmin && isConnected && (
            <Alert className="bg-muted/50 border-muted">
              <Info className="h-4 w-4" />
              <AlertDescription className="text-sm">
                Price estimation available. Actual swapping will be enabled soon for all users.
              </AlertDescription>
            </Alert>
          )}

          {/* Swap Button */}
          {!isConnected ? (
            <Button onClick={connectWallet} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
              Connect Wallet
            </Button>
          ) : !isAdmin ? (
            <Button disabled className="w-full bg-muted text-muted-foreground cursor-not-allowed">
              Coming Soon - Swap Available for Admin Only
            </Button>
          ) : (
            <Button
              onClick={handleSwap}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={!fromAmount || !toAmount || isSwapping || isCalculating}
            >
              {isSwapping ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Swapping...
                </>
              ) : !fromAmount || !toAmount ? (
                "Enter Amount"
              ) : (
                "Swap Tokens"
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
