'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import PollDetail from '@/components/PollDetail'
import {
  NETWORK_PASSPHRASE,
  TOKEN_ID,
  addressToScVal,
  getContract,
  getPollById,
  getPollResults,
  getPollVotes,
  server,
  u32ToScVal,
  u64ToScVal,
  waitForTransaction,
  Poll,
  PollResults,
  Vote,
} from '@/lib/stellar'
import * as StellarSDK from '@stellar/stellar-sdk'
import { getAddress, isAllowed, setAllowed, signTransaction } from '@stellar/freighter-api'

export default function PollDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const pollId = useMemo(() => Number(params?.id), [params?.id])

  const [poll, setPoll] = useState<Poll | null>(null)
  const [results, setResults] = useState<PollResults | null>(null)
  const [votes, setVotes] = useState<Vote[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [account, setAccount] = useState('')

  const loadData = async () => {
    if (!Number.isInteger(pollId) || pollId < 0) {
      setError('Invalid poll id.')
      setLoading(false)
      return
    }

    try {
      setError('')
      const [pollData, pollResults, pollVotes] = await Promise.all([
        getPollById(pollId),
        getPollResults(pollId),
        getPollVotes(pollId),
      ])

      setPoll(pollData)
      setResults(pollResults)
      setVotes(pollVotes)
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Failed to load poll data.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const loadWallet = async () => {
      try {
        const allowed = await isAllowed()
        if (allowed.isAllowed) {
          const addressResult = await getAddress()
          if (addressResult.address) {
            setAccount(addressResult.address)
          }
        }
      } catch (walletError) {
        console.error('Failed to load wallet:', walletError)
      }
    }

    loadWallet()
    loadData()
  }, [pollId])

  const ensureWallet = async (): Promise<string> => {
    if (account) return account

    const allowedResult = await setAllowed()
    if (!allowedResult.isAllowed) {
      throw new Error(allowedResult.error || 'Wallet permission is required.')
    }

    const addressResult = await getAddress()
    if (!addressResult.address) {
      throw new Error(addressResult.error || 'Failed to read wallet address.')
    }

    setAccount(addressResult.address)
    return addressResult.address
  }

  const signAndSend = async (
    address: string,
    operation: StellarSDK.xdr.Operation,
  ) => {
    const source = await server.getAccount(address)

    const tx = new StellarSDK.TransactionBuilder(source, {
      fee: StellarSDK.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(operation)
      .setTimeout(30)
      .build()

    const prepared = await server.prepareTransaction(tx)
    const signed = await signTransaction(prepared.toXDR(), {
      networkPassphrase: NETWORK_PASSPHRASE,
      address,
    })

    if (signed.error || !signed.signedTxXdr) {
      throw new Error(signed.error || 'Transaction signing failed.')
    }

    const signedTx = StellarSDK.TransactionBuilder.fromXDR(
      signed.signedTxXdr,
      NETWORK_PASSPHRASE,
    )

    const sendResult = await server.sendTransaction(signedTx)
    if (sendResult.status === 'ERROR') {
      throw new Error(
        sendResult.errorResult
          ? sendResult.errorResult.toXDR('base64')
          : 'Transaction submission failed.'
      )
    }

    if (sendResult.hash) {
      await waitForTransaction(sendResult.hash)
    }
  }

  const handleVote = async (optionIndex: number) => {
    setActionLoading(true)
    try {
      const walletAddress = await ensureWallet()
      const operation = getContract().call(
        'vote_with_payment',
        addressToScVal(walletAddress),
        u64ToScVal(pollId),
        u32ToScVal(optionIndex),
        addressToScVal(TOKEN_ID),
      )

      await signAndSend(walletAddress, operation)
      await loadData()
    } finally {
      setActionLoading(false)
    }
  }

  const handleClose = async () => {
    setActionLoading(true)
    try {
      const walletAddress = await ensureWallet()
      const operation = getContract().call(
        'close_poll',
        u64ToScVal(pollId),
        addressToScVal(walletAddress),
      )

      await signAndSend(walletAddress, operation)
      await loadData()
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="text-gray-600">Loading poll...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-4">
        <p className="text-red-600">{error}</p>
        <Button variant="outline" onClick={() => router.push('/')}>Back to Polls</Button>
      </div>
    )
  }

  if (!poll || !results) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-4">
        <p className="text-gray-600">Poll not found.</p>
        <Button variant="outline" onClick={() => router.push('/')}>Back to Polls</Button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PollDetail
        poll={poll}
        results={results}
        votes={votes}
        userAddress={account}
        onBack={() => router.push('/')}
        onVote={handleVote}
        onClose={handleClose}
      />
      {actionLoading && (
        <p className="text-sm text-gray-500 mt-4">Transaction in progress...</p>
      )}
    </div>
  )
}
