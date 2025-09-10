"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, Wallet, TrendingUp, Gift, Droplets, ArrowUpDown, ExternalLink, Loader2, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useWeb3 } from "@/hooks/use-web3"
import { useTokenBalance } from "@/hooks/use-token-balance"
import { useProfile } from "@/hooks/use-profile"
import { CHAIN_CONFIG } from "@/lib/web3-config"

export default function ProfileDashboard() {
  const { account, isConnected, connectWallet } = useWeb3()
  const { transactions, lpPositions, totalRewards, isLoading, formatTimeAgo, refetch } = useProfile(
    null, // We'll pass signer through context or props in real implementation
    account || "",
  )

  const { balance: ethBalance } = useTokenBalance("ETH", account, null)
  const { balance: txRateBalance } = useTokenBalance("TxRate", account, null)
  const { balance: wxethBalance } = useTokenBalance("WxETH", account, null)
  const { balance: usdtBalance } = useTokenBalance("USDT", account, null)

  const calculatePortfolioValue = () => {
    // Mock calculation - in real app, would use current prices
    const ethValue = Number(ethBalance) * 2400 // Mock ETH price
    const txRateValue = Number(txRateBalance) * 0.006 // $0.006 per TxRate
    const wxethValue = Number(wxethBalance) * 2400 // Mock ETH price
    const usdtValue = Number(usdtBalance) * 1 // $1 per USDT
    const lpValue = lpPositions.reduce((sum, pos) => sum + Number.parseFloat(pos.liquidity.replace("$", "")), 0)

    return ethValue + txRateValue + wxethValue + usdtValue + lpValue
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "Swap":
        return <ArrowUpDown className="w-4 h-4" />
      case "Airdrop":
        return <Gift className="w-4 h-4" />
      case "Add LP":
      case "Remove LP":
        return <Droplets className="w-4 h-4" />
      case "Presale":
        return <TrendingUp className="w-4 h-4" />
      default:
        return <ArrowUpDown className="w-4 h-4" />
    }
  }

  const openInExplorer = (hash: string) => {
    window.open(`${CHAIN_CONFIG.blockExplorer}/tx/${hash}`, "_blank")
  }

  if (!isConnected) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center">
            <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold text-card-foreground mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground mb-6">
              Connect your wallet to view your profile and transaction history
            </p>
            <Button onClick={connectWallet} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Profile Header */}
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-card-foreground">Wallet Profile</h2>
                <p className="text-muted-foreground font-mono text-sm">
                  {account?.slice(0, 6)}...{account?.slice(-4)}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="secondary" className="bg-accent text-accent-foreground">
                Active User
              </Badge>
              <Button variant="outline" size="sm" onClick={() => openInExplorer(account || "")}>
                <ExternalLink className="w-4 h-4 mr-2" />
                View on Explorer
              </Button>
              <Button variant="ghost" size="sm" onClick={refetch} disabled={isLoading}>
                <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Wallet className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Portfolio</p>
                <p className="text-lg font-semibold text-card-foreground">${calculatePortfolioValue().toFixed(2)}</p>
                <p className="text-xs text-accent">+8.7% (24h)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Total Rewards</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {Number(totalRewards.total).toLocaleString()} TxRate
                </p>
                <p className="text-xs text-accent">+{Math.floor(Number(totalRewards.total) * 0.1)} (7d)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Droplets className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">LP Value</p>
                <p className="text-lg font-semibold text-card-foreground">
                  $
                  {lpPositions
                    .reduce((sum, pos) => sum + Number.parseFloat(pos.liquidity.replace("$", "")), 0)
                    .toFixed(2)}
                </p>
                <p className="text-xs text-accent">{lpPositions.length} positions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <ArrowUpDown className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Total Swaps</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {transactions.filter((tx) => tx.type === "Swap").length}
                </p>
                <p className="text-xs text-accent">This month</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Information */}
      <Tabs defaultValue="balances" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="balances">Token Balances</TabsTrigger>
          <TabsTrigger value="liquidity">LP Positions</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
          <TabsTrigger value="history">Transaction History</TabsTrigger>
        </TabsList>

        <TabsContent value="balances" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {[
              {
                token: "ETH",
                balance: ethBalance,
                value: (Number(ethBalance) * 2400).toFixed(2),
                change: "+3.2%",
              },
              {
                token: "TxRate",
                balance: txRateBalance,
                value: (Number(txRateBalance) * 0.006).toFixed(2),
                change: "+12.5%",
              },
              {
                token: "WxETH",
                balance: wxethBalance,
                value: (Number(wxethBalance) * 2400).toFixed(2),
                change: "+2.1%",
              },
              { token: "USDT", balance: usdtBalance, value: Number(usdtBalance).toFixed(2), change: "0.0%" },
            ].map((balance) => (
              <Card key={balance.token} className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-primary-foreground">
                          {balance.token.slice(0, 2)}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-card-foreground">{balance.token}</h3>
                        <p className="text-sm text-muted-foreground">{Number(balance.balance).toFixed(6)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-card-foreground">${balance.value}</p>
                      <Badge variant={balance.change.startsWith("+") ? "default" : "secondary"} className="text-xs">
                        {balance.change}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="liquidity" className="space-y-4 mt-6">
          {lpPositions.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Droplets className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold text-card-foreground mb-2">No Liquidity Positions</h3>
                <p className="text-muted-foreground">You haven't provided liquidity to any pools yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {lpPositions.map((position) => (
                <Card key={position.pair} className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-card-foreground">{position.pair}</h3>
                        <p className="text-sm text-muted-foreground">Pool Share: {position.share}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="font-semibold text-card-foreground">{position.liquidity}</p>
                        <Badge variant="secondary" className="bg-accent text-accent-foreground">
                          {position.apr} APR
                        </Badge>
                        <p className="text-xs text-muted-foreground">Earned: {position.earned}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rewards" className="space-y-4 mt-6">
          <Alert className="bg-accent/10 border-accent">
            <Gift className="h-4 w-4" />
            <AlertDescription>
              You've earned a total of {Number(totalRewards.total).toLocaleString()} TxRate through swaps, referrals,
              and LP rewards!
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Swap Rewards</CardTitle>
                <CardDescription>Earned from trading</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-card-foreground">
                  {Number(totalRewards.swap).toLocaleString()} TxRate
                </p>
                <p className="text-sm text-muted-foreground">
                  {transactions.filter((tx) => tx.type === "Swap").length} swaps completed
                </p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Referral Rewards</CardTitle>
                <CardDescription>Earned from referrals</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-card-foreground">
                  {Number(totalRewards.referral).toLocaleString()} TxRate
                </p>
                <p className="text-sm text-muted-foreground">Available to claim</p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">LP Rewards</CardTitle>
                <CardDescription>Earned from providing liquidity</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-card-foreground">
                  {Number(totalRewards.lp).toLocaleString()} TxRate
                </p>
                <p className="text-sm text-muted-foreground">From {lpPositions.length} LP positions</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4 mt-6">
          {isLoading ? (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" />
                <p className="text-muted-foreground">Loading transaction history...</p>
              </CardContent>
            </Card>
          ) : transactions.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <ArrowUpDown className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold text-card-foreground mb-2">No Transactions</h3>
                <p className="text-muted-foreground">
                  Your transaction history will appear here once you start using TxSwap.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <Card key={tx.id} className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                          {getTransactionIcon(tx.type)}
                        </div>
                        <div>
                          <h4 className="font-medium text-card-foreground">{tx.type}</h4>
                          <p className="text-sm text-muted-foreground">
                            {tx.from} → {tx.to}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-accent text-accent-foreground mb-1">
                          {tx.reward}
                        </Badge>
                        <p className="text-xs text-muted-foreground">{formatTimeAgo(tx.timestamp)}</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto p-0 text-xs text-primary"
                          onClick={() => openInExplorer(tx.hash)}
                        >
                          View Tx
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
