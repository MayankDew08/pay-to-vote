import { Suspense } from 'react'
import HeroSection from '@/components/HeroSection'
import PollsList from '@/components/PollsList'
import FinancialInfo from '@/components/FinancialInfo'
import { Card, CardContent } from '@/components/ui/card'

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <HeroSection />

      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <FinancialInfo
          voteCost="0.1"
          totalPool="150.00"
        />

        <div className="mt-12">
          <Suspense fallback={
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-gray-500">Loading polls...</p>
              </CardContent>
            </Card>
          }>
            <PollsList />
          </Suspense>
        </div>
      </div>
    </div>
  )
}