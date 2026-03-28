import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { BarChart3, Calendar, User, Trophy } from 'lucide-react'
import { shortenAddress, formatTimestamp, timeRemaining } from '@/lib/utils'

interface PollCardProps {
  poll: {
    id: number
    title: string
    description: string
    creator: string
    option_a: {
      label: string
      wallet: string
      vote_count: number
    }
    option_b: {
      label: string
      wallet: string
      vote_count: number
    }
    is_active: boolean
    created_at: number
    ends_at: number
  }
  onClick: () => void
}

export default function PollCard({ poll, onClick }: PollCardProps) {
  const optionAVotes = Number(poll.option_a.vote_count)
  const optionBVotes = Number(poll.option_b.vote_count)
  const totalVotes = optionAVotes + optionBVotes
  const optionAPercentage = totalVotes > 0 ? (optionAVotes / totalVotes) * 100 : 0
  const optionBPercentage = totalVotes > 0 ? (optionBVotes / totalVotes) * 100 : 0

  // Calculate prize pool based on total votes and 0.1 XLM per vote
  const prizePool = totalVotes * 0.1

  return (
    <Card
      className="cursor-pointer transition-all hover:shadow-md bg-white border border-gray-200"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg font-semibold text-gray-900">
            {poll.title}
          </CardTitle>
          <span
            className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
              poll.is_active
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-gray-50 text-gray-700 border border-gray-200'
            }`}
          >
            {poll.is_active ? 'Active' : 'Closed'}
          </span>
        </div>
        {poll.description && (
          <CardDescription className="text-sm text-gray-600">
            {poll.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center text-gray-600">
            <User className="w-3 h-3 mr-2 text-gray-400" />
            <span>{shortenAddress(poll.creator)}</span>
          </div>
          <div className="flex items-center text-gray-600">
            <Calendar className="w-3 h-3 mr-2 text-gray-400" />
            <span suppressHydrationWarning>
              {poll.ends_at === 0
                ? 'No limit'
                : poll.is_active
                ? timeRemaining(poll.ends_at)
                : formatTimestamp(poll.ends_at)}
            </span>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-900">{poll.option_a.label}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-semibold">{poll.option_a.vote_count}</span>
                <span className="text-xs text-gray-500">votes</span>
                <span className="text-xs text-green-600 font-medium">
                  ({optionAPercentage.toFixed(0)}%)
                </span>
              </div>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div
                className="bg-gray-900 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${optionAPercentage}%` }}
              />
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-900">{poll.option_b.label}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-semibold">{poll.option_b.vote_count}</span>
                <span className="text-xs text-gray-500">votes</span>
                <span className="text-xs text-green-600 font-medium">
                  ({optionBPercentage.toFixed(0)}%)
                </span>
              </div>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div
                className="bg-gray-900 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${optionBPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <BarChart3 className="w-4 h-4 text-gray-400 mr-2" />
              <div>
                <span className="text-sm font-semibold text-gray-900">{totalVotes}</span>
                <span className="text-xs text-gray-500 ml-1">votes</span>
              </div>
            </div>
            {poll.is_active && prizePool > 0 && (
              <div className="flex items-center">
                <Trophy className="w-4 h-4 text-yellow-600 mr-1" />
                <div>
                  <span className="text-sm font-semibold text-gray-900">{prizePool.toFixed(1)} XLM</span>
                  <span className="text-xs text-gray-500 ml-1">pool</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
