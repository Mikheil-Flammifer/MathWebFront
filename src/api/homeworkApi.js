import api from './axios'

const data = (response) => response.data.data

export const homeworkApi = {
  list: (page = 0) => api.get('/api/homework', { params: { page, size: 20 } }).then(data),
  connections: (page = 0) => api.get('/api/homework/connections', { params: { page, size: 20 } }).then(data),
  invite: (studentId) => api.post('/api/homework/invitations', { studentId }),
  accept: (id) => api.post(`/api/homework/invitations/${id}/accept`),
  removeConnection: (id) => api.delete(`/api/homework/connections/${id}`),
  create: (body) => api.post('/api/homework', body).then(data),
  get: (id) => api.get(`/api/homework/${id}`).then(data),
  submit: (id, answers) => api.post(`/api/homework/${id}/submit`, { answers }).then(data),
  feedback: (id, text) => api.put(`/api/homework/${id}/feedback`, { text }).then(data),
}
