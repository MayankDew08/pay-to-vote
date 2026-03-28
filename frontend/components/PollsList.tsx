'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import PollCard from '@/components/PollCard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { Poll, getPollById, getPollCount } from '@/lib/stellar'

export default function PollsList() {
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    const loadPolls = async () => {
      try {
        setLoading(true)
        setError('')

        const count = await getPollCount()
        if (count <= 0) {
          setPolls([])
          return
        }

        const ids = Array.from({ length: count }, (_, index) => index)
        const fetched = await Promise.all(
          ids.map(async (id) => {
            try {
              return await getPollById(id)
            } catch {
              return null
            }
          })
        )

        setPolls(
          fetched
            .filter((poll): poll is Poll => Boolean(poll))
            .sort((a, b) => b.id - a.id)
        )
      } catch (loadError) {
        const message = loadError instanceof Error ? loadError.message : 'Failed to load polls.'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadPolls()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Active Polls</h2>
          <p className="text-gray-600 mt-1">
            Vote on polls that interest you. Each vote costs 0.1 XLM.
          </p>
        </div>
        <Button onClick={() => router.push('/create')}>
          <Plus className="w-4 h-4 mr-2" />
          Create Poll
        </Button>
      </div>

      {loading ? (
        <Card>
          <CardHeader>
            <CardTitle>Loading Polls</CardTitle>
            <CardDescription>Fetching polls from the contract...</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500">Please wait while we load the latest polls.</p>
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardHeader>
            <CardTitle>Could Not Load Polls</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </CardContent>
        </Card>
      ) : polls.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Plus className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No polls yet. Create your first one!</p>
            <Link href="/create">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Poll
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {polls.map((poll) => (
            <Link key={poll.id} href={`/polls/${poll.id}`}>
              <PollCard
                poll={poll}
                onClick={() => {}}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}