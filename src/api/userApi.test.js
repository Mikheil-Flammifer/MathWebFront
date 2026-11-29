import { describe, expect, it, vi } from 'vitest'
import api from './axios'
import { userApi } from './userApi'

vi.mock('./axios', () => ({ default: { post: vi.fn() } }))

describe('avatar upload', () => {
  it('sends the file under the multipart name expected by the backend', () => {
    const file = new File(['image'], 'avatar.png', { type: 'image/png' })
    userApi.uploadAvatar(file)
    const [url, form] = api.post.mock.calls[0]
    expect(url).toBe('/api/users/me/avatar')
    expect(form.get('file')).toBe(file)
    expect(form.has('avatar')).toBe(false)
  })
})
