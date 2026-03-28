'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './ui/dialog'
import { Label } from './ui/label'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Button } from './ui/button'

interface CreatePollModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (pollData: {
    title: string
    description: string
    optionALabel: string
    optionAWallet: string
    optionBLabel: string
    optionBWallet: string
    durationSeconds: number
  }) => void
  userAddress: string
}

export default function CreatePollModal({
  isOpen,
  onClose,
  onSubmit,
  userAddress,
}: CreatePollModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [optionALabel, setOptionALabel] = useState('')
  const [optionAWallet, setOptionAWallet] = useState('')
  const [optionBLabel, setOptionBLabel] = useState('')
  const [optionBWallet, setOptionBWallet] = useState('')
  const [durationHours, setDurationHours] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const durationSeconds = durationHours ? parseInt(durationHours) * 3600 : 0

      await onSubmit({
        title,
        description,
        optionALabel,
        optionAWallet: optionAWallet || userAddress,
        optionBLabel,
        optionBWallet: optionBWallet || userAddress,
        durationSeconds,
      })

      // Reset form
      setTitle('')
      setDescription('')
      setOptionALabel('')
      setOptionAWallet('')
      setOptionBLabel('')
      setOptionBWallet('')
      setDurationHours('')
      onClose()
    } catch (error) {
      console.error('Error creating poll:', error)
      alert('Failed to create poll. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
            Create New Poll
          </DialogTitle>
          <DialogDescription>
            Create a pay-to-vote poll where each vote costs 0.1 XLM. Votes are sent to the option wallets.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4 text-gray-900 dark:text-gray-100">
          <div className="space-y-2">
            <Label htmlFor="title">Poll Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Best Programming Language"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide context for the poll..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="option-a-label">Option A Label *</Label>
              <Input
                id="option-a-label"
                value={optionALabel}
                onChange={(e) => setOptionALabel(e.target.value)}
                placeholder="e.g., Rust"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="option-a-wallet">
                Option A Wallet (optional, defaults to your address)
              </Label>
              <Input
                id="option-a-wallet"
                value={optionAWallet}
                onChange={(e) => setOptionAWallet(e.target.value)}
                placeholder="G..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="option-b-label">Option B Label *</Label>
              <Input
                id="option-b-label"
                value={optionBLabel}
                onChange={(e) => setOptionBLabel(e.target.value)}
                placeholder="e.g., Python"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="option-b-wallet">
                Option B Wallet (optional, defaults to your address)
              </Label>
              <Input
                id="option-b-wallet"
                value={optionBWallet}
                onChange={(e) => setOptionBWallet(e.target.value)}
                placeholder="G..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Duration (hours, optional)</Label>
            <Input
              id="duration"
              type="number"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              placeholder="e.g., 24 (leave empty for no time limit)"
              min="0"
            />
          </div>

          <DialogFooter className="gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Poll'} Create poll includes a payment of 0.1 XLM
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
