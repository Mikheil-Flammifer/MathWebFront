import api from './axios'
const data = r => r.data.data
export const examApi = {
  list: page => api.get('/api/exams', { params: { page } }).then(data),
  create: body => api.post('/api/exams', body).then(data),
  templates: () => api.get('/api/exams/templates').then(data),
  assignTemplate: (code, studentId) => api.post(`/api/exams/templates/${encodeURIComponent(code)}/assign`, { studentId }).then(data),
  get: id => api.get(`/api/exams/${id}`).then(data),
  history: id => api.get(`/api/exams/${id}/history`).then(data),
  start: id => api.post(`/api/exams/${id}/start`).then(data),
  heartbeat: (id, token) => api.post(`/api/exams/${id}/heartbeat`, { token }).then(data),
  answer: (id, question, body) => api.put(`/api/exams/${id}/answers/${question}`, body).then(data),
  finish: (id, reason, attemptId) => api.post(`/api/exams/${id}/finish`, { reason, attemptId }).then(data),
  retake: id => api.post(`/api/exams/${id}/retake`).then(data),
  followup: id => api.post(`/api/exams/${id}/followup`).then(data),
}
