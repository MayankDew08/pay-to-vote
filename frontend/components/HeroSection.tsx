import { Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function HeroSection() {
  return (
    <div className="relative overflow-hidden bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="relative z-10 px-4 py-24 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center">
            <div className="mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-900 mb-6">
                <Wallet className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 mb-4">
                Vote with XLM
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 leading-relaxed">
                Create and participate in polls where votes cost 0.1 XLM. The winning option receives the full prize pool.
              </p>
            </div>

            <div className="max-w-md mx-auto mb-8">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">0.1 XLM</p>
                  <p className="text-xs text-gray-500">per vote</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-700">100% 🏆</p>
                  <p className="text-xs text-gray-500">to winner</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-700">∞</p>
                  <p className="text-xs text-gray-500">polls</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/create">
                <Button size="lg" className="w-full sm:w-auto">
                  Create Poll
                </Button>
              </Link>
              <Link href="/polls">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Browse Polls
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}