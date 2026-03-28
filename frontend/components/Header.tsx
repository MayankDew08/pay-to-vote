import WalletConnect from '@/components/WalletConnect'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Wallet } from 'lucide-react'

export default function Header() {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2 group">
              <div className="p-2 rounded-lg bg-gray-900 group-hover:bg-gray-800 transition-colors">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="font-semibold text-gray-900 text-lg">PayToVote</span>
            </Link>
            <nav className="hidden sm:flex space-x-6">
              <Link
                href="/"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors px-2 py-1 rounded-md hover:bg-gray-100"
              >
                Polls
              </Link>
              <Link
                href="/create"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors px-2 py-1 rounded-md hover:bg-gray-100"
              >
                Create
              </Link>
            </nav>
          </div>
          <WalletConnect />
        </div>
      </div>
    </header>
  )
}