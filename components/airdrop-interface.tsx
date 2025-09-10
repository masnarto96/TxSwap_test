"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Gift, Users, Coins, ExternalLink, Copy, Loader2, CheckCircle, XCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { useWeb3 } from "@/hooks/use-web3"
import { useAirdrop } from "@/hooks/use-airdrop"
import { useToast } from "@/hooks/use-toast"

export default function AirdropInterface() {
  const [referralCode, setReferralCode] = useState("")
  const [airdropData, setAirdropData] = useState<{
    hasClaimedAirdrop: boolean
    referralBalance: string
    airdropActive: boolean
    claimFee: string
    airdropAmount: string
  } | null>(null)
  const [isLoadingData, setIsLoadingData] = useState(false)

  const { signer, account, isConnected, connectWallet } = useWeb3()
  const {
    getAirdropInfo,
    claimAirdrop,
    claimReferralReward,
    generateReferralCode,
    parseReferralCode,
    isClaimingAirdrop,
    isClaimingReferral,
  } = useAirdrop(signer)
  const { toast } = useToast()

  // Mock airdrop stats - in real app, these would come from contract events
  const airdropStats = {
    totalAllocation: 5000000,
    claimed: 2847500,
    remaining: 2152500,
    claimers: 813,
    progress: 56.95,
  }

  const userReferralCode = account ? generateReferralCode(account) : ""

  const loadAirdropData = async () => {
    if (!account || !signer) return

    setIsLoadingData(true)
    try {
      const data = await getAirdropInfo(account)
      setAirdropData(data)
    } catch (error) {
      console.error("Error loading airdrop data:", error)
    } finally {
      setIsLoadingData(false)
    }
  }

  const handleClaim = async () => {
    if (!isConnected) {
      connectWallet()
      return
    }

    if (!account) return

    const referrerAddress = referralCode ? parseReferralCode(referralCode) : undefined
    const success = await claimAirdrop(account, referrerAddress)

    if (success) {
      loadAirdropData()
      setReferralCode("")
    }
  }

  const handleClaimReferral = async () => {
    const success = await claimReferralReward()
    if (success) {
      loadAirdropData()
    }
  }

  const copyReferralLink = () => {
    const link = `https://txswap.dex/airdrop?ref=${userReferralCode}`
    navigator.clipboard.writeText(link)
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard",
    })
  }

  const copyReferralCode = () => {
    navigator.clipboard.writeText(userReferralCode)
    toast({
      title: "Copied!",
      description: "Referral code copied to clipboard",
    })
  }

  useEffect(() => {
    loadAirdropData()
  }, [account, signer])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Airdrop Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Gift className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Total Allocation</p>
                <p className="text-lg font-semibold text-card-foreground">5M TxRate</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Claimers</p>
                <p className="text-lg font-semibold text-card-foreground">{airdropStats.claimers.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Coins className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Claimed</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {(airdropStats.claimed / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Gift className="w-5 h-5 text-destructive" />
              <div>
                <p className="text-sm text-muted-foreground">Remaining</p>
                <p className="text-lg font-semibold text-card-foreground">
                  {(airdropStats.remaining / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Airdrop Progress</span>
              <span className="text-card-foreground font-medium">{airdropStats.progress}%</span>
            </div>
            <Progress value={airdropStats.progress} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>First Come, First Served - {airdropStats.remaining.toLocaleString()} TxRate remaining</span>
              <span>
                Status:{" "}
                {airdropData?.airdropActive ? (
                  <Badge variant="default" className="bg-accent text-accent-foreground">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Claim Airdrop */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground flex items-center space-x-2">
              <Gift className="w-5 h-5" />
              <span>Claim Airdrop</span>
              {airdropData?.hasClaimedAirdrop && <CheckCircle className="w-4 h-4 text-accent" />}
            </CardTitle>
            <CardDescription>
              {airdropData?.hasClaimedAirdrop
                ? "You have already claimed your airdrop"
                : "Claim your 3,500 TxRate tokens (FCFS basis)"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoadingData ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <>
                <div className="space-y-4 p-4 bg-muted rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base Allocation</span>
                    <Badge variant="secondary" className="bg-accent text-accent-foreground">
                      {airdropData?.airdropAmount || "3,500"} TxRate
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Claim Fee</span>
                    <span className="text-foreground font-medium">{airdropData?.claimFee || "0.00024"} ETH</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Referral Bonus</span>
                    <Badge variant="outline">+150 TxRate</Badge>
                  </div>
                </div>

                {!airdropData?.hasClaimedAirdrop && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-card-foreground">Referral Code (Optional)</Label>
                    <Input
                      placeholder="Enter referral code for bonus"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      className="bg-input border-border text-foreground"
                      disabled={isClaimingAirdrop}
                    />
                    <p className="text-xs text-muted-foreground">Referrer must have claimed airdrop previously</p>
                  </div>
                )}

                {airdropData?.hasClaimedAirdrop ? (
                  <Alert className="bg-accent/10 border-accent">
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      You have successfully claimed your airdrop allocation!
                    </AlertDescription>
                  </Alert>
                ) : !airdropData?.airdropActive ? (
                  <Alert className="bg-destructive/10 border-destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm">Airdrop is currently not active.</AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="bg-accent/10 border-accent">
                    <Gift className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      Each wallet can only claim once. Make sure you're connected with the right wallet!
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
                ) : (
                  <Button
                    onClick={handleClaim}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={
                      airdropData?.hasClaimedAirdrop ||
                      !airdropData?.airdropActive ||
                      isClaimingAirdrop ||
                      isLoadingData
                    }
                  >
                    {isClaimingAirdrop ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Claiming...
                      </>
                    ) : airdropData?.hasClaimedAirdrop ? (
                      "Already Claimed"
                    ) : (
                      `Claim ${airdropData?.airdropAmount || "3,500"} TxRate`
                    )}
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Referral System */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>Referral System</span>
            </CardTitle>
            <CardDescription>Earn 300 TxRate for each successful referral</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-card-foreground">Your Referral Code</Label>
              <div className="flex space-x-2">
                <Input value={userReferralCode} readOnly className="bg-input border-border text-foreground" />
                <Button variant="outline" size="sm" onClick={copyReferralCode}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-card-foreground">Referral Link</Label>
              <div className="flex space-x-2">
                <Input
                  value={`txswap.dex/airdrop?ref=${userReferralCode}`}
                  readOnly
                  className="bg-input border-border text-foreground text-xs"
                />
                <Button variant="outline" size="sm" onClick={copyReferralLink}>
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Referral Balance</span>
                <Badge variant="secondary" className="bg-accent text-accent-foreground">
                  {airdropData?.referralBalance || "0"} TxRate
                </Badge>
              </div>

              <Button
                onClick={handleClaimReferral}
                variant="outline"
                className="w-full bg-transparent"
                disabled={
                  !airdropData?.referralBalance ||
                  Number(airdropData.referralBalance) === 0 ||
                  isClaimingReferral ||
                  isLoadingData
                }
              >
                {isClaimingReferral ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Claiming...
                  </>
                ) : (
                  "Claim Referral Rewards"
                )}
              </Button>

              <p className="text-xs text-muted-foreground">No fees for claiming referral rewards</p>
            </div>

            <Alert className="bg-primary/10 border-primary">
              <Users className="h-4 w-4" />
              <AlertDescription className="text-sm">
                Share your referral link to earn 300 TxRate per successful claim!
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
