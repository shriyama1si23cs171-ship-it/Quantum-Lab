import axios from 'axios'
import type {
  Experiment, ExperimentList, DashboardStats,
  Dataset, DatasetInfo,
  BandwidthAnalysisConfig, ConcentrationAnalysisConfig,
  DatasetConfig, QuantumKernelConfig, ClassicalConfig
} from '../types'

const api = axios.create({
  baseURL: '/api',
  timeout: 300000, // 5 min — quantum experiments can be slow
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.detail || err.message || 'Unknown error'
    return Promise.reject(new Error(message))
  }
)

// ---- Health ----
export const healthCheck = () => api.get('/health').then(r => r.data)

// ---- Datasets ----
export const listDatasets = (): Promise<{ datasets: Dataset[] }> =>
  api.get('/datasets/').then(r => r.data)

export const getDatasetInfo = (
  name: string,
  params?: { n_samples?: number; n_features?: number; noise?: number; random_seed?: number }
): Promise<DatasetInfo> =>
  api.get(`/datasets/${name}/info`, { params }).then(r => r.data)

export const uploadDataset = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/datasets/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)
}

// ---- Experiments ----
export const createExperiment = (data: {
  name: string
  description?: string
  model_type: string
  dataset_config: DatasetConfig
  quantum_config?: QuantumKernelConfig
  classical_config?: ClassicalConfig
}): Promise<Experiment> =>
  api.post('/experiments/', data).then(r => r.data)

export const listExperiments = (params?: {
  skip?: number
  limit?: number
  model_type?: string
  status?: string
}): Promise<ExperimentList> =>
  api.get('/experiments/', { params }).then(r => r.data)

export const getExperiment = (id: number): Promise<Experiment> =>
  api.get(`/experiments/${id}`).then(r => r.data)

export const getExperimentResults = (id: number) =>
  api.get(`/experiments/${id}/results`).then(r => r.data)

export const deleteExperiment = (id: number) =>
  api.delete(`/experiments/${id}`).then(r => r.data)

export const getDashboardStats = (): Promise<DashboardStats> =>
  api.get('/experiments/dashboard').then(r => r.data)

// ---- Quantum Analysis ----
export const startBandwidthAnalysis = (config: BandwidthAnalysisConfig) =>
  api.post('/quantum/bandwidth', config).then(r => r.data)

export const startConcentrationAnalysis = (config: ConcentrationAnalysisConfig) =>
  api.post('/quantum/concentration', config).then(r => r.data)

// ---- Reports ----
export const downloadExperimentPdf = (id: number) =>
  api.get(`/reports/${id}/pdf`, { responseType: 'blob' }).then(r => r.data)

export const downloadExperimentCsv = (id: number) =>
  api.get(`/reports/${id}/csv`, { responseType: 'blob' }).then(r => r.data)

export const downloadSummaryCsv = () =>
  api.get('/reports/summary/csv', { responseType: 'blob' }).then(r => r.data)

// ---- Helpers ----
export const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default api
