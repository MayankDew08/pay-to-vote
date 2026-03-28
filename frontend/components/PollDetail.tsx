'use client'

import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { ArrowLeft, CheckCircle, Clock, User, Award, TrendingUp, XCircle } from 'lucide-react'
import { shortenAddress, formatTimestamp, formatAmount } from '@/lib/utils'
import { Poll, Vote, VoteRecord, PollResults } from '@/lib/stellar'
import { signTransaction } from '@stellar/freighter-api'
import * as StellarSDK from '@stellar/stellar-sdk'

interface PollDetailProps {
  poll: Poll
  results: PollResults
  votes: Vote[]
  userAddress: string
  onBack: () => void
  onVote: (optionIndex: number) => Promise<void>
  onClose: () => Promise<void>
}

export default function PollDetail({
  poll,
  results,
  votes,
  userAddress,
  onBack,
  onVote,
  onClose,
}: PollDetailProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)

  const totalVotes = Number(results.total_votes)
  const optionAVotes = Number(results.option_a_votes)
  const optionBVotes = Number(results.option_b_votes)

  const optionAPercentage = totalVotes > 0
    ? (optionAVotes / totalVotes) * 100
    : 0
  const optionBPercentage = totalVotes > 0
    ? (optionBVotes / totalVotes) * 100
    : 0

  const userVoted = votes.some((v: any) => v.voter === userAddress)
  const userVote = userVoted
    ? votes.find((v: any) => v.voter === userAddress)
    : null

  const handleVote = async () => {
    if (selectedOption === null || hasVoted) return

    setLoading(true)
    try {
      await onVote(selectedOption)
      setHasVoted(true)
    } catch (error) {
      console.error('Error voting:', error)
      alert('Failed to cast vote. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleClosePoll = async () => {
    if (!confirm('Are you sure you want to close this poll? This action cannot be undone.')) {
      return
    }

    setLoading(true)
    try {
      await onClose()
    } catch (error) {
      console.error('Error closing poll:', error)
      alert('Failed to close poll. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const timeRemainingText = () => {
    const endsAt = Number(poll.ends_at)
    if (endsAt === 0) return 'No time limit'
    const now = Math.floor(Date.now() / 1000)
    const remaining = endsAt - now
    if (remaining <= 0) return 'Poll has ended'

    const hours = Math.floor(remaining / 3600)
    const minutes = Math.floor((remaining % 3600) / 60)
    if (hours > 0) return `${hours} hours, ${minutes} minutes remaining`
    return `${minutes} minutes remaining`
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Poll Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {poll.title}
                  </CardTitle>
                  <CardDescription className="mt-2 text-base">
                    {poll.description}
                  </CardDescription>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    poll.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {poll.is_active ? 'Active' : 'Closed'}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User className="w-4 h-4" />
                <span>Created by {shortenAddress(poll.creator)}</span>
              </div>
              {poll.ends_at > 0 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>{timeRemainingText()}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <TrendingUp className="w-4 h-4" />
                <span>
                  {totalVotes} votes • {formatAmount(results.total_value)} XLM total value
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Voting Results */}
          <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
            <CardHeader>
              <CardTitle className="text-xl">Voting Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Option A */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-lg font-semibold text-gray-800">
                    {results.option_a_label}
                  </span>
                  <span className="text-sm text-gray-600">
                    {optionAVotes} votes
                  </span>
                </div>
                <div className="relative">
                  <div className="w-full bg-gray-200 rounded-full h-8">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500"
                      style={{ width: `${optionAPercentage}%` }}
                    >
                      <span className="text-white text-sm font-semibold">
                        {optionAPercentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Option B */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-lg font-semibold text-gray-800">
                    {results.option_b_label}
                  </span>
                  <span className="text-sm text-gray-600">
                    {optionBVotes} votes
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-8">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-purple-600 h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500"
                    style={{ width: `${optionBPercentage}%` }}
                  >
                    <span className="text-white text-sm font-semibold">
                      {optionBPercentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Voting Action */}
              {poll.is_active && !userVoted && !userVote && (
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600 mb-3">
                    Cast your vote (costs 0.1 XLM)
                  </p>
                  <div className="flex gap-3">
                    <Button
                      onClick={() => setSelectedOption(0)}
                      variant={selectedOption === 0 ? 'default' : 'outline'}
                      className="flex-1"
                    >
                      {results.option_a_label}
                    </Button>
                    <Button
                      onClick={() => setSelectedOption(1)}
                      variant={selectedOption === 1 ? 'default' : 'outline'}
                      className="flex-1"
                    >
                      {results.option_b_label}
                    </Button>
                  </div>
                  <Button
                    onClick={handleVote}
                    disabled={selectedOption === null || loading}
                    className="w-full mt-3"
                  >
                    {loading ? 'Voting...' : `Vote with 0.1 XLM`}
                  </Button>
                </div>
              )}

              {userVoted && userVote && (
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">
                      You voted for: {userVote.option_index === 0
                        ? results.option_a_label
                        : results.option_b_label}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Votes */}
          {votes.length > 0 && (
            <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
              <CardHeader>
                <CardTitle className="text-xl">Recent Votes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {votes.slice(-10).reverse().map((vote: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <User className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {shortenAddress(vote.voter)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(Number(vote.timestamp) * 1000).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {vote.option_index === 0
                            ? results.option_a_label
                            : results.option_b_label}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatAmount(vote.amount)} XLM
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions */}
          {poll.is_active && poll.creator === userAddress && (
            <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
              <CardHeader>
                <CardTitle className="text-lg">Poll Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={handleClosePoll}
                  variant="destructive"
                  className="w-full"
                  disabled={loading}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Close Poll
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Stats */}
          <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
            <CardHeader>
              <CardTitle className="text-lg">Poll Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Votes</span>
                <span className="text-sm font-medium">{totalVotes}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Value</span>
                <span className="text-sm font-medium">
                  {formatAmount(results.total_value)} XLM
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Vote Cost</span>
                <span className="text-sm font-medium">0.1 XLM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Created</span>
                <span className="text-sm font-medium">
                  {formatTimestamp(poll.created_at)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Winner */}
          {!poll.is_active && totalVotes > 0 && (
            <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-600" />
                  Winner
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {optionAVotes > optionBVotes
                    ? results.option_a_label
                    : results.option_b_label}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  with {Math.max(optionAVotes, optionBVotes)} votes (
                  {optionAVotes > optionBVotes
                    ? optionAPercentage.toFixed(1)
                    : optionBPercentage.toFixed(1)}
                  %)
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
