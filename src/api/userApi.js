import api from './axios'

export const userApi = {
  getMe:          ()      => api.get('/api/users/me'),
  updateMe:       (data)  => api.put('/api/users/me', data),
  changePassword: (data)  => api.put('/api/users/me/password', data),
  exportData:     ()      => api.get('/api/users/me/export'),
  deleteAccount:  (data)  => api.delete('/api/users/me', { data }),
  getStats:       ()      => api.get('/api/users/me/stats'),
  getProgress:    ()      => api.get('/api/users/me/progress'),
  uploadAvatar:   (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/api/users/me/avatar', form)
  },
}
