import { BarChart3, Coins } from 'lucide-react'

interface FinancialInfoProps {
  walletBalance?: string
  voteCost: string
  totalPool?: string
  tokenSymbol?: string
}

export default function FinancialInfo({ walletBalance, voteCost, totalPool, tokenSymbol = 'XLM' }: FinancialInfoProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Coins className="w-4 h-4 text-yellow-600" />
          Financial Info
        </h3>
        <Coins className="w-5 h-5 text-gray-400" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {walletBalance && (
          <div className="p-3 bg-gray-50 rounded-md">
            <p className="text-xs text-gray-500 mb-1">Your Balance</p>
            <p className="text-lg font-bold text-gray-900">
              {walletBalance} {tokenSymbol}
            </p>
          </div>
        )}

        <div className="p-3 bg-red-50 rounded-md">
          <p className="text-xs text-red-600 mb-1">Vote Cost</p>
          <p className="text-lg font-bold text-red-700">
            {voteCost} {tokenSymbol}
          </p>
        </div>

        {totalPool && (
          <div className="p-3 bg-green-50 rounded-md">
            <p className="text-xs text-green-600 mb-1">Prize Pool</p>
            <p className="text-lg font-bold text-green-700">
              {totalPool} {tokenSymbol}
            </p>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-gray-100">
        <div className="flex items-center text-xs text-gray-500">
          <BarChart3 className="w-3 h-3 mr-1" />
          <span>All transactions use Stellar blockchain</span>
        </div>
      </div>
    </div>
  )
}