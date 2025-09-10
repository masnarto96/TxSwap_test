"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { ArrowUpDown, Droplets, Gift, ShoppingCart, User, Wallet } from "lucide-react"
import SwapInterface from "@/components/swap-interface"
import LiquidityInterface from "@/components/liquidity-interface"
import AirdropInterface from "@/components/airdrop-interface"
import PresaleInterface from "@/components/presale-interface"
import ProfileDashboard from "@/components/profile-dashboard"
import { useWeb3 } from "@/hooks/use-web3"

export default function TxSwapDEX() {
  const [activeTab, setActiveTab] = useState("swap")
  const { account, isConnected, connectWallet } = useWeb3()

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <ArrowUpDown className="w-4 h-4 text-primary-foreground" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">TxSwap DEX</h1>
              </div>
              <Badge variant="secondary" className="bg-accent text-accent-foreground">
                Base Sepolia
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="text-sm">
                TxRate: $0.006
              </Badge>
              {isConnected ? (
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="font-mono text-xs">
                    {account?.slice(0, 6)}...{account?.slice(-4)}
                  </Badge>
                  <div className="w-2 h-2 bg-accent rounded-full"></div>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={connectWallet}>
                  <Wallet className="w-4 h-4 mr-2" />
                  Connect Wallet
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Navigation Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-8">
              <TabsTrigger value="swap" className="flex items-center space-x-2">
                <ArrowUpDown className="w-4 h-4" />
                <span>Swap</span>
              </TabsTrigger>
              <TabsTrigger value="liquidity" className="flex items-center space-x-2">
                <Droplets className="w-4 h-4" />
                <span>Liquidity</span>
              </TabsTrigger>
              <TabsTrigger value="airdrop" className="flex items-center space-x-2">
                <Gift className="w-4 h-4" />
                <span>Airdrop</span>
              </TabsTrigger>
              <TabsTrigger value="presale" className="flex items-center space-x-2">
                <ShoppingCart className="w-4 h-4" />
                <span>Presale</span>
              </TabsTrigger>
              <TabsTrigger value="profile" className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>Profile</span>
              </TabsTrigger>
            </TabsList>

            {/* Tab Content */}
            <TabsContent value="swap">
              <SwapInterface />
            </TabsContent>

            <TabsContent value="liquidity">
              <LiquidityInterface />
            </TabsContent>

            <TabsContent value="airdrop">
              <AirdropInterface />
            </TabsContent>

            <TabsContent value="presale">
              <PresaleInterface />
            </TabsContent>

            <TabsContent value="profile">
              <ProfileDashboard />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-semibold text-foreground mb-4">TxSwap DEX</h3>
              <p className="text-muted-foreground text-sm">
                A decentralized exchange built on Base Sepolia testnet with advanced tokenomics and reward systems.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-3">Token Info</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Total Supply: 50M TxRate</li>
                <li>Airdrop: 5M TxRate</li>
                <li>Presale: 15M TxRate</li>
                <li>Treasury: 20M TxRate</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-3">Contracts</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>WxETH: 0xE2a3...F1fB7</li>
                <li>USDT: 0xEbFB...983F6e3</li>
                <li>Network: Base Sepolia</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Instant Swap Rewards</li>
                <li>LP Holder Benefits</li>
                <li>Referral System</li>
                <li>FCFS Airdrop</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-4 text-center text-sm text-muted-foreground">
            © 2024 TxSwap DEX. Built for Base Sepolia Testnet.
          </div>
        </div>
      </footer>
    </div>
  )
}
