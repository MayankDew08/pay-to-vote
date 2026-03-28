'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AlertCircle, CheckCircle, Wallet } from 'lucide-react'
import FinancialInfo from '@/components/FinancialInfo'
import * as StellarSDK from '@stellar/stellar-sdk'
import { signTransaction, setAllowed, isAllowed, getAddress } from '@stellar/freighter-api'
import { server, getContract, addressToScVal, stringToScVal, u64ToScVal, NETWORK } from '@/lib/stellar'
import { shortenAddress } from '@/lib/utils'

export default function CreatePollPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    optionALabel: '',
    optionAWallet: '',
    optionBLabel: '',
    optionBWallet: '',
    durationHours: '',
  })
  const [mounted, setMounted] = useState(false)
  const [account, setAccount] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const loadAccount = async () => {
      try {
        const allowed = await isAllowed()
        if (allowed.isAllowed) {
          const addressResult = await getAddress()
          if (addressResult.address) {
            setAccount(addressResult.address)
          }
        }
      } catch (error) {
        console.error('Failed to load wallet account:', error)
      }
    }

    loadAccount()
  }, [mounted])

  const networkPassphrase = NETWORK === 'mainnet'
    ? StellarSDK.Networks.PUBLIC
    : StellarSDK.Networks.TESTNET

  const isValidAddress = (address: string) =>
    StellarSDK.StrKey.isValidEd25519PublicKey(address)

  const connectWallet = async () => {
    try {
      setErrorMessage('')
      const allowResponse = await setAllowed()
      if (!allowResponse.isAllowed) {
        throw new Error(allowResponse.error || 'Wallet permission was not granted')
      }

      const addressResult = await getAddress()
      if (!addressResult.address) {
        throw new Error(addressResult.error || 'Could not read wallet address')
      }

      setAccount(addressResult.address)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to connect wallet'
      setErrorMessage(message)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!account) {
      setErrorMessage('Connect your Freighter wallet before creating a poll.')
      return
    }

    const durationSeconds = formData.durationHours
      ? Number(formData.durationHours) * 3600
      : 0

    if (Number.isNaN(durationSeconds) || durationSeconds < 0) {
      setErrorMessage('Duration must be a valid non-negative number of hours.')
      return
    }

    if (!isValidAddress(formData.optionAWallet) || !isValidAddress(formData.optionBWallet)) {
      setErrorMessage('Please enter valid Stellar wallet addresses for both options.')
      return
    }

    setIsSubmitting(true)

    try {
      const sourceAccount = await server.getAccount(account)
      const contract = getContract()

      const tx = new StellarSDK.TransactionBuilder(sourceAccount, {
        fee: StellarSDK.BASE_FEE,
        networkPassphrase,
      })
        .addOperation(
          contract.call(
            'create_poll',
            addressToScVal(account),
            stringToScVal(formData.title),
            stringToScVal(formData.description),
            stringToScVal(formData.optionALabel),
            addressToScVal(formData.optionAWallet),
            stringToScVal(formData.optionBLabel),
            addressToScVal(formData.optionBWallet),
            u64ToScVal(durationSeconds),
          )
        )
        .setTimeout(30)
        .build()

      const preparedTx = await server.prepareTransaction(tx)
      const signed = await signTransaction(preparedTx.toXDR(), {
        networkPassphrase,
        address: account,
      })

      if (signed.error || !signed.signedTxXdr) {
        throw new Error(signed.error || 'Transaction signing was rejected.')
      }

      const signedTx = StellarSDK.TransactionBuilder.fromXDR(
        signed.signedTxXdr,
        networkPassphrase,
      )

      const sendResult = await server.sendTransaction(signedTx)

      if (sendResult.status === 'ERROR') {
        throw new Error(
          sendResult.errorResult
            ? sendResult.errorResult.toXDR('base64')
            : 'Transaction failed to submit.'
        )
      }

      setSuccessMessage('Poll created successfully. Redirecting...')
      router.push('/')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create poll'
      setErrorMessage(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Create New Poll</h1>
        <p className="text-gray-600">Create a poll where each vote costs 0.1 XLM. The winning option receives the prize pool.</p>
      </div>

      <FinancialInfo
        voteCost="0.1"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Wallet</CardTitle>
        </CardHeader>
        <CardContent>
          {mounted && account ? (
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-gray-200 bg-gray-50">
              <Wallet className="w-4 h-4 text-gray-700" />
              <span className="text-sm font-mono text-gray-900">{shortenAddress(account)}</span>
            </div>
          ) : (
            <Button type="button" onClick={connectWallet}>Connect Wallet</Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Poll Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium text-gray-900">
                    Poll Title
                  </Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g., Best DeFi Protocol of 2024"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm font-medium text-gray-900">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe what this poll is about..."
                    rows={4}
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Option A</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="optionALabel" className="text-sm font-medium text-gray-900">
                      Label
                    </Label>
                    <Input
                      id="optionALabel"
                      name="optionALabel"
                      value={formData.optionALabel}
                      onChange={handleChange}
                      placeholder="e.g., Uniswap"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="optionAWallet" className="text-sm font-medium text-gray-900">
                      Wallet Address
                    </Label>
                    <Input
                      id="optionAWallet"
                      name="optionAWallet"
                      value={formData.optionAWallet}
                      onChange={handleChange}
                      placeholder="e.g., GABC...DEFG"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Option B</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="optionBLabel" className="text-sm font-medium text-gray-900">
                      Label
                    </Label>
                    <Input
                      id="optionBLabel"
                      name="optionBLabel"
                      value={formData.optionBLabel}
                      onChange={handleChange}
                      placeholder="e.g., Curve Finance"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="optionBWallet" className="text-sm font-medium text-gray-900">
                      Wallet Address
                    </Label>
                    <Input
                      id="optionBWallet"
                      name="optionBWallet"
                      value={formData.optionBWallet}
                      onChange={handleChange}
                      placeholder="e.g., GABC...HIJK"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="durationHours" className="text-sm font-medium text-gray-900">
                    Duration (hours)
                  </Label>
                  <Input
                    id="durationHours"
                    name="durationHours"
                    type="number"
                    value={formData.durationHours}
                    onChange={handleChange}
                    placeholder="24 - Leave empty for no time limit"
                    min="0"
                  />
                  <p className="text-xs text-gray-500">
                    Leave empty if you want the poll to have no time limit
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex items-start">
                  <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 mr-3" />
                  <div>
                    <h3 className="text-sm font-medium text-blue-900">Transaction Cost</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Each vote costs 0.1 XLM. This amount goes to the winning option's wallet. You'll need XLM in your wallet to create this poll.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-700 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                {successMessage}
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={isSubmitting || !account}>
                {isSubmitting ? 'Creating Poll...' : 'Create Poll'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}