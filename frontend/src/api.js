import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

export const scanUrl = (url, includeVt = false) =>
  api.post('/scan', { url, include_virustotal: includeVt }).then(r => r.data)

export const bulkScan = (urls, includeVt = false) =>
  api.post('/scan/bulk', { urls, include_virustotal: includeVt }).then(r => r.data)

export const getHistory = (page = 1, perPage = 10, risk = null) => {
  const params = { page, per_page: perPage }
  if (risk) params.risk = risk
  return api.get('/history', { params }).then(r => r.data)
}

export const getStats = () =>
  api.get('/stats').then(r => r.data)

export const deleteRecord = (id) =>
  api.delete(`/history/${id}`).then(r => r.data)

export default api