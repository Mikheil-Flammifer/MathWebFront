import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ChapterVideoPlayer from './ChapterVideoPlayer'

describe('chapter video player', () => {
  it('expands sections and seeks to a selected section', () => {
    const { container } = render(<ChapterVideoPlayer video={{ streamUrl: '/video' }} chapters={[{ title: 'Introduction', startSeconds: 0 }, { title: 'Examples', startSeconds: 30 }]} />)
    const video = container.querySelector('video')
    Object.defineProperty(video, 'duration', { configurable: true, value: 120 })
    fireEvent.durationChange(video)
    expect(screen.getByRole('button', { name: /video sections/i })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: /video sections/i }))
    fireEvent.click(screen.getByRole('button', { name: /examples/i }))
    expect(video.currentTime).toBe(30)
    expect(screen.getByRole('button', { name: /examples/i })).toHaveAttribute('aria-current', 'true')
    expect(container.querySelectorAll('[aria-hidden="true"] span')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: /video sections/i }))
    expect(screen.queryByRole('navigation', { name: /video sections/i })).not.toBeInTheDocument()
  })
})
