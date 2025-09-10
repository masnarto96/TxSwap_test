"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShoppingCart, TrendingUp, Clock, DollarSign, Loader2, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useWeb3 } from "@/hooks/use-web3"
import { useTokenBalance } from "@/hooks/use-token-balance"
import { usePresale } from "@/hooks/use-presale"

export default function PresaleInterface() {
  const [ethAmount, setEthAmount] = useState("")
  const [usdtAmount, setUsdtAmount] = useState("")
  const [ethTokenAmount, setEthTokenAmount] = useState("")
  const [usdtTokenAmount, setUsdtTokenAmount] = useState("")
  const [presaleData, setPresaleData] = useState<{
    tokensSold: string
    presaleActive: boolean
    ethPrice: string
  } | null>(null)
  const [userPurchases, setUserPurchases] = useState("0")
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [isCalculatingETH, setIsCalculatingETH] = useState(false)
  const [isCalculatingUSDT, setIsCalculatingUSDT] = useState(false)

  const { signer, account, isConnected, connectWallet } = useWeb3()
  const {
    getPresaleInfo,
    getUserPurchases,
    getTokenAmountForETH,
    getTokenAmountForUSDT,
    buyWithETH,
    buyWithUSDT,
    isBuyingWithETH,
    isBuyingWithUSDT,
  } = usePresale(signer)

  const { balance: ethBalance, refetch: refetchETH } = useTokenBalance("WxETH", account, signer?.provider || null)
  const { balance: usdtBalance, refetch: refetchUSDT } = useTokenBalance("USDT", account, signer?.provider || null)

  // Presale constants
  const PRESALE_ALLOCATION = 15000000
  const TOKEN_PRICE = 0.006

  const loadPresaleData = async () => {
    if (!signer) return

    setIsLoadingData(true)
    try {
      const [presaleInfo, purchases] = await Promise.all([
        getPresaleInfo(),
        account ? getUserPurchases(account) : Promise.resolve("0"),
      ])

      setPresaleData(presaleInfo)
      setUserPurchases(purchases)
    } catch (error) {
      console.error("Error loading presale data:", error)
    } finally {
      setIsLoadingData(false)
    }
  }

  const calculateETHTokens = async (eth: string) => {
    if (!eth || isNaN(Number(eth))) {
      setEthTokenAmount("")
      return
    }

    setIsCalculatingETH(true)
    try {
      const tokens = await getTokenAmountForETH(eth)
      setEthTokenAmount(tokens)
    } catch (error) {
      console.error("Error calculating ETH tokens:", error)
      setEthTokenAmount("")
    } finally {
      setIsCalculatingETH(false)
    }
  }

  const calculateUSDTTokens = async (usdt: string) => {
    if (!usdt || isNaN(Number(usdt))) {
      setUsdtTokenAmount("")
      return
    }

    setIsCalculatingUSDT(true)
    try {
      const tokens = await getTokenAmountForUSDT(usdt)
      setUsdtTokenAmount(tokens)
    } catch (error) {
      console.error("Error calculating USDT tokens:", error)
      setUsdtTokenAmount("")
    } finally {
      setIsCalculatingUSDT(false)
    }
  }

  const handleETHChange = (value: string) => {
    setEthAmount(value)
    calculateETHTokens(value)
  }

  const handleUSDTChange = (value: string) => {
    setUsdtAmount(value)
    calculateUSDTTokens(value)
  }

  const handleBuyWithETH = async () => {
    if (!isConnected) {
      connectWallet()
      return
    }

    if (!ethAmount) return

    const success = await buyWithETH(ethAmount)
    if (success) {
      setEthAmount("")
      setEthTokenAmount("")
      refetchETH()
      loadPresaleData()
    }
  }

  const handleBuyWithUSDT = async () => {
    if (!isConnected) {
      connectWallet()
      return
    }

    if (!usdtAmount || !account) return

    const success = await buyWithUSDT(usdtAmount, account)
    if (success) {
      setUsdtAmount("")
      setUsdtTokenAmount("")
      refetchUSDT()
      loadPresaleData()
    }
  }

  const getPresaleProgress = () => {
    if (!presaleData) return 0
    return (Number(presaleData.tokensSold) / PRESALE_ALLOCATION) * 100
  }

  const getRemainingTokens = () => {
    if (!presaleData) return PRESALE_ALLOCATION
    return PRESALE_ALLOCATION - Number(presaleData.tokensSold)
  }

  const getTotalRaised = () => {
    if (!presaleData) return 0
    return Number(presaleData.tokensSold) * TOKEN_PRICE
  }

  useEffect(() => {
    loadPresaleData()
  }, [signer, account])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Presale Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Token Price</p>
                <p className="text-lg font-semibold text-card-foreground">${TOKEN_PRICE}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Raised</p>
                <p className="text-lg font-semibold text-card-foreground">
                  ${getTotalRaised().toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <ShoppingCart className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Sold</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {presaleData ? (Number(presaleData.tokensSold) / 1000000).toFixed(1) : "0"}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-destructive" />
              <div>
                <p className="text-sm text-muted-foreground">Remaining</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {(getRemainingTokens() / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="space-y-2 flex-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Presale Progress</span>
                <div className="flex items-center space-x-2">
                  <span className="text-card-foreground font-medium">{getPresaleProgress().toFixed(1)}%</span>
                  <Button variant="ghost" size="sm" onClick={loadPresaleData} disabled={isLoadingData}>
                    <RefreshCw className={`w-3 h-3 ${isLoadingData ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </div>
              <Progress value={getPresaleProgress()} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{presaleData ? Number(presaleData.tokensSold).toLocaleString() : "0"} TxRate sold</span>
                <span>
                  Status:{" "}
                  {presaleData?.presaleActive ? (
                    <Badge variant="default" className="bg-accent text-accent-foreground">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Inactive</Badge>
                  )}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Purchase Interface */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-card-foreground flex items-center space-x-2">
            <ShoppingCart className="w-5 h-5" />
            <span>Buy TxRate Tokens</span>
          </CardTitle>
          <CardDescription>Purchase TxRate tokens at ${TOKEN_PRICE} each with ETH or USDT</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="eth" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="eth">Pay with ETH</TabsTrigger>
              <TabsTrigger value="usdt">Pay with USDT</TabsTrigger>
            </TabsList>

            <TabsContent value="eth" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-card-foreground">ETH Amount</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={ethAmount}
                    onChange={(e) => handleETHChange(e.target.value)}
                    className="bg-input border-border text-foreground"
                    disabled={isBuyingWithETH}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleETHChange(ethBalance)}
                    disabled={!ethBalance || Number(ethBalance) === 0}
                  >
                    MAX
                  </Button>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Balance: {Number(ethBalance).toFixed(6)} ETH</span>
                  <span>ETH Price: ${presaleData ? Number(presaleData.ethPrice).toLocaleString() : "2,400"}</span>
                </div>
              </div>

              {ethAmount && (
                <div className="space-y-2 p-3 bg-muted rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">USD Value</span>
                    <span className="text-foreground">
                      ${presaleData ? (Number(ethAmount) * Number(presaleData.ethPrice)).toFixed(2) : "0.00"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm items-center">
                    <span className="text-muted-foreground">TxRate Tokens</span>
                    <div className="flex items-center space-x-2">
                      {isCalculatingETH && <Loader2 className="w-3 h-3 animate-spin" />}
                      <Badge variant="secondary" className="bg-accent text-accent-foreground">
                        {ethTokenAmount ? Number(ethTokenAmount).toLocaleString() : "0"} TxRate
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {!isConnected ? (
                <Button
                  onClick={connectWallet}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Connect Wallet
                </Button>
              ) : (
                <Button
                  onClick={handleBuyWithETH}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!ethAmount || isBuyingWithETH || !presaleData?.presaleActive}
                >
                  {isBuyingWithETH ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Purchasing...
                    </>
                  ) : !presaleData?.presaleActive ? (
                    "Presale Inactive"
                  ) : (
                    "Buy with ETH"
                  )}
                </Button>
              )}
            </TabsContent>

            <TabsContent value="usdt" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-card-foreground">USDT Amount</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={usdtAmount}
                    onChange={(e) => handleUSDTChange(e.target.value)}
                    className="bg-input border-border text-foreground"
                    disabled={isBuyingWithUSDT}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUSDTChange(usdtBalance)}
                    disabled={!usdtBalance || Number(usdtBalance) === 0}
                  >
                    MAX
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">Balance: {Number(usdtBalance).toFixed(2)} USDT</div>
              </div>

              {usdtAmount && (
                <div className="space-y-2 p-3 bg-muted rounded-lg">
                  <div className="flex justify-between text-sm items-center">
                    <span className="text-muted-foreground">TxRate Tokens</span>
                    <div className="flex items-center space-x-2">
                      {isCalculatingUSDT && <Loader2 className="w-3 h-3 animate-spin" />}
                      <Badge variant="secondary" className="bg-accent text-accent-foreground">
                        {usdtTokenAmount ? Number(usdtTokenAmount).toLocaleString() : "0"} TxRate
                      </Badge>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Price per Token</span>
                    <span className="text-foreground">${TOKEN_PRICE}</span>
                  </div>
                </div>
              )}

              {!isConnected ? (
                <Button
                  onClick={connectWallet}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Connect Wallet
                </Button>
              ) : (
                <Button
                  onClick={handleBuyWithUSDT}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!usdtAmount || isBuyingWithUSDT || !presaleData?.presaleActive}
                >
                  {isBuyingWithUSDT ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Purchasing...
                    </>
                  ) : !presaleData?.presaleActive ? (
                    "Presale Inactive"
                  ) : (
                    "Buy with USDT"
                  )}
                </Button>
              )}
            </TabsContent>
          </Tabs>

          <Alert className="mt-4 bg-primary/10 border-primary">
            <TrendingUp className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Early presale participants get the best price! Tokens will be distributed after presale ends.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Presale Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground text-lg">Presale Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Allocation</span>
              <span className="text-foreground font-medium">15M TxRate</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Token Price</span>
              <span className="text-foreground font-medium">${TOKEN_PRICE} USDT</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Min Purchase</span>
              <span className="text-foreground font-medium">$50 USD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Max Purchase</span>
              <span className="text-foreground font-medium">$2,000 USD</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground text-lg">Your Purchases</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Purchased</span>
              <span className="text-foreground font-medium">{Number(userPurchases).toLocaleString()} TxRate</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Spent</span>
              <span className="text-foreground font-medium">${(Number(userPurchases) * TOKEN_PRICE).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={Number(userPurchases) > 0 ? "default" : "outline"}>
                {Number(userPurchases) > 0 ? "Participated" : "Not Participated"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
