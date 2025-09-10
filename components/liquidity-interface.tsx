"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Plus, Minus, Droplets, TrendingUp, Loader2, RefreshCw, Info } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useWeb3 } from "@/hooks/use-web3"
import { useTokenBalance } from "@/hooks/use-token-balance"
import { useLiquidity } from "@/hooks/use-liquidity"
import { ADMIN_WALLET } from "@/lib/web3-config"

const liquidityPools = [
  {
    pair: "ETH/USDT",
    token0: "ETH" as const,
    token1: "USDT" as const,
    apr: "28.5%",
  },
  {
    pair: "TxRate/USDT",
    token0: "TxRate" as const,
    token1: "USDT" as const,
    apr: "45.2%",
  },
  {
    pair: "WxETH/USDT",
    token0: "WxETH" as const,
    token1: "USDT" as const,
    apr: "32.8%",
  },
  {
    pair: "TxRate/ETH",
    token0: "TxRate" as const,
    token1: "ETH" as const,
    apr: "52.1%",
  },
]

export default function LiquidityInterface() {
  const [selectedPool, setSelectedPool] = useState(liquidityPools[0])
  const [token0Amount, setToken0Amount] = useState("")
  const [token1Amount, setToken1Amount] = useState("")
  const [removePercentage, setRemovePercentage] = useState("25")
  const [poolData, setPoolData] = useState<{
    reserve0: string
    reserve1: string
    userLiquidity: string
    totalLiquidity: string
  } | null>(null)
  const [isLoadingPool, setIsLoadingPool] = useState(false)

  const { signer, account, isConnected, connectWallet } = useWeb3()
  const {
    getPoolReserves,
    getUserLiquidity,
    addLiquidity,
    removeLiquidity,
    calculateLiquidityValue,
    isAddingLiquidity,
    isRemovingLiquidity,
  } = useLiquidity(signer)

  const { balance: token0Balance, refetch: refetchToken0 } = useTokenBalance(
    selectedPool.token0,
    account,
    signer?.provider || null,
  )
  const { balance: token1Balance, refetch: refetchToken1 } = useTokenBalance(
    selectedPool.token1,
    account,
    signer?.provider || null,
  )

  const loadPoolData = async () => {
    if (!signer || !account) return

    setIsLoadingPool(true)
    try {
      const reserves = await getPoolReserves(selectedPool.token0, selectedPool.token1)
      const userLiq = await getUserLiquidity(selectedPool.token0, selectedPool.token1, account)

      if (reserves) {
        setPoolData({
          reserve0: reserves.reserve0,
          reserve1: reserves.reserve1,
          userLiquidity: userLiq,
          totalLiquidity: "1000000", // Mock total liquidity - would come from contract
        })
      }
    } catch (error) {
      console.error("Error loading pool data:", error)
    } finally {
      setIsLoadingPool(false)
    }
  }

  const handleToken0Change = (value: string) => {
    setToken0Amount(value)
    if (value && !isNaN(Number(value)) && poolData) {
      // Calculate proportional amount for token1
      const ratio = Number(poolData.reserve1) / Number(poolData.reserve0)
      setToken1Amount((Number(value) * ratio).toFixed(6))
    } else {
      setToken1Amount("")
    }
  }

  const handleAddLiquidity = async () => {
    if (!isConnected) {
      connectWallet()
      return
    }

    if (!token0Amount || !token1Amount) return

    const success = await addLiquidity(selectedPool.token0, selectedPool.token1, token0Amount, token1Amount)
    if (success) {
      setToken0Amount("")
      setToken1Amount("")
      refetchToken0()
      refetchToken1()
      loadPoolData()
    }
  }

  const handleRemoveLiquidity = async () => {
    if (!poolData || !poolData.userLiquidity) return

    const liquidityToRemove = (Number(poolData.userLiquidity) * Number(removePercentage)) / 100
    const success = await removeLiquidity(selectedPool.token0, selectedPool.token1, liquidityToRemove.toString())

    if (success) {
      refetchToken0()
      refetchToken1()
      loadPoolData()
    }
  }

  const getRemovalAmounts = () => {
    if (!poolData) return { amount0: "0", amount1: "0" }

    const liquidityToRemove = (Number(poolData.userLiquidity) * Number(removePercentage)) / 100
    return calculateLiquidityValue(
      liquidityToRemove.toString(),
      poolData.totalLiquidity,
      poolData.reserve0,
      poolData.reserve1,
    )
  }

  const calculatePoolShare = () => {
    if (!poolData || Number(poolData.totalLiquidity) === 0) return "0"
    return ((Number(poolData.userLiquidity) / Number(poolData.totalLiquidity)) * 100).toFixed(4)
  }

  const calculateLPTokens = () => {
    if (!token0Amount || !token1Amount) return "0"
    // Simplified calculation - in reality this would be sqrt(amount0 * amount1)
    return ((Number(token0Amount) * Number(token1Amount)) / 1000).toFixed(4)
  }

  const isAdmin = account?.toLowerCase() === ADMIN_WALLET.toLowerCase()

  useEffect(() => {
    loadPoolData()
  }, [selectedPool, signer, account])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Pool Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {liquidityPools.map((pool) => (
          <Card
            key={pool.pair}
            className={`bg-card border-border cursor-pointer transition-colors ${
              selectedPool.pair === pool.pair ? "ring-2 ring-primary" : "hover:bg-card/80"
            }`}
            onClick={() => setSelectedPool(pool)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-card-foreground">{pool.pair}</h3>
                <Badge variant="secondary" className="bg-accent text-accent-foreground">
                  {pool.apr}
                </Badge>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TVL</span>
                  <span className="text-foreground font-medium">
                    {poolData && selectedPool.pair === pool.pair
                      ? `$${(Number(poolData.reserve1) * 2).toLocaleString()}`
                      : "Loading..."}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">My Liquidity</span>
                  <span className="text-foreground font-medium">
                    {poolData && selectedPool.pair === pool.pair && Number(poolData.userLiquidity) > 0
                      ? `$${(Number(poolData.userLiquidity) * 100).toFixed(2)}`
                      : "$0.00"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add/Remove Liquidity */}
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Droplets className="w-5 h-5" />
              <div>
                <CardTitle className="text-card-foreground">Manage Liquidity - {selectedPool.pair}</CardTitle>
                <CardDescription>Add or remove liquidity to earn trading fees and LP rewards</CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={loadPoolData} disabled={isLoadingPool}>
              <RefreshCw className={`w-4 h-4 ${isLoadingPool ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="add" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="add" className="flex items-center space-x-2">
                <Plus className="w-4 h-4" />
                <span>Add Liquidity</span>
              </TabsTrigger>
              <TabsTrigger value="remove" className="flex items-center space-x-2">
                <Minus className="w-4 h-4" />
                <span>Remove Liquidity</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="add" className="space-y-4 mt-6">
              {/* Token 0 Input */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-card-foreground">{selectedPool.token0}</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={token0Amount}
                    onChange={(e) => handleToken0Change(e.target.value)}
                    className="flex-1 bg-input border-border text-foreground"
                    disabled={isAddingLiquidity}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToken0Change(token0Balance)}
                    disabled={!token0Balance || Number(token0Balance) === 0}
                  >
                    MAX
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">Balance: {Number(token0Balance).toFixed(6)}</div>
              </div>

              {/* Token 1 Input */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-card-foreground">{selectedPool.token1}</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={token1Amount}
                    readOnly
                    className="flex-1 bg-input border-border text-foreground"
                  />
                  <Button variant="outline" size="sm" disabled>
                    MAX
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">Balance: {Number(token1Balance).toFixed(6)}</div>
              </div>

              {/* Pool Info */}
              {token0Amount && token1Amount && (
                <div className="space-y-2 p-3 bg-muted rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Pool Share</span>
                    <span className="text-foreground">{calculatePoolShare()}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">LP Tokens</span>
                    <span className="text-foreground">~{calculateLPTokens()}</span>
                  </div>
                </div>
              )}

              <Alert className="bg-accent/10 border-accent">
                <TrendingUp className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  LP holders receive 500 TxRate rewards distributed proportionally for each swap in this pool!
                </AlertDescription>
              </Alert>

              {!isAdmin && isConnected && (
                <Alert className="bg-muted/50 border-muted">
                  <Info className="h-4 w-4" />
                  <AlertDescription className="text-sm">
                    Liquidity management is currently available for admin only. Coming soon for all users.
                  </AlertDescription>
                </Alert>
              )}

              {!isConnected ? (
                <Button
                  onClick={connectWallet}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Connect Wallet
                </Button>
              ) : !isAdmin ? (
                <Button disabled className="w-full bg-muted text-muted-foreground cursor-not-allowed">
                  Coming Soon - Add Liquidity Available for Admin Only
                </Button>
              ) : (
                <Button
                  onClick={handleAddLiquidity}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!token0Amount || !token1Amount || isAddingLiquidity}
                >
                  {isAddingLiquidity ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Adding Liquidity...
                    </>
                  ) : (
                    "Add Liquidity"
                  )}
                </Button>
              )}
            </TabsContent>

            <TabsContent value="remove" className="space-y-4 mt-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-card-foreground">Remove Percentage</Label>
                  <div className="flex space-x-2">
                    {["25", "50", "75", "100"].map((percent) => (
                      <Button
                        key={percent}
                        variant={removePercentage === percent ? "default" : "outline"}
                        size="sm"
                        onClick={() => setRemovePercentage(percent)}
                        className="flex-1"
                      >
                        {percent}%
                      </Button>
                    ))}
                  </div>
                </div>

                {poolData && Number(poolData.userLiquidity) > 0 && (
                  <div className="space-y-2 p-3 bg-muted rounded-lg">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">You will receive</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground">{selectedPool.token0}</span>
                      <span className="text-foreground">{getRemovalAmounts().amount0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground">{selectedPool.token1}</span>
                      <span className="text-foreground">{getRemovalAmounts().amount1}</span>
                    </div>
                  </div>
                )}

                {!isAdmin ? (
                  <Button disabled className="w-full bg-muted text-muted-foreground cursor-not-allowed">
                    Coming Soon - Remove Liquidity Available for Admin Only
                  </Button>
                ) : (
                  <Button
                    onClick={handleRemoveLiquidity}
                    className="w-full bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                    disabled={!poolData || Number(poolData.userLiquidity) === 0 || isRemovingLiquidity}
                  >
                    {isRemovingLiquidity ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Removing Liquidity...
                      </>
                    ) : Number(poolData?.userLiquidity || "0") === 0 ? (
                      "No Liquidity to Remove"
                    ) : (
                      "Remove Liquidity"
                    )}
                  </Button>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
