// Core experiment types matching backend schemas

export type ExperimentStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
export type ModelType = 'quantum_kernel' | 'linear_svm' | 'rbf_svm' | 'bandwidth_analysis' | 'concentration_analysis'

export interface DatasetConfig {
  name: string
  n_samples: number
  n_features: number
  noise: number
  test_size: number
  random_seed: number
  feature_indices?: number[]
}

export interface QuantumKernelConfig {
  n_qubits: number
  circuit_depth: number
  input_scaling: number
  feature_map_type: string
}

export interface ClassicalConfig {
  kernel: string
  C: number
  gamma: string
}

export interface KernelStatistics {
  matrix_mean: number
  matrix_std: number
  off_diag_mean: number
  off_diag_variance: number
  off_diag_std: number
  off_diag_min: number
  off_diag_max: number
  eigenvalues: number[]
  max_eigenvalue: number
  min_eigenvalue: number
  effective_rank: number | null
  n_positive_eigenvalues: number
}

export interface PerformanceMetrics {
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  training_time: number
  prediction_time: number
  total_time: number
  n_correct: number
  n_total: number
  confusion_matrix?: number[][]
  classification_report?: Record<string, unknown>
}

export interface Experiment {
  id: number
  name: string
  description?: string
  status: ExperimentStatus
  model_type: ModelType
  dataset_name: string
  n_samples: number
  n_features: number
  noise: number
  test_size: number
  random_seed: number
  n_qubits?: number
  circuit_depth?: number
  input_scaling?: number
  feature_map_type?: string
  classical_kernel?: string
  accuracy?: number
  precision?: number
  recall?: number
  f1_score?: number
  kernel_mean?: number
  kernel_variance?: number
  kernel_std?: number
  effective_rank?: number
  training_time?: number
  prediction_time?: number
  total_time?: number
  results_json?: string
  error_message?: string
  created_at: string
  updated_at?: string
  completed_at?: string
}

export interface ExperimentList {
  experiments: Experiment[]
  total: number
}

export interface DashboardStats {
  total_experiments: number
  quantum_experiments: number
  classical_experiments: number
  best_accuracy: number | null
  avg_kernel_variance: number | null
  recent_experiments: Experiment[]
}

export interface Dataset {
  id: string
  name: string
  description: string
}

export interface DatasetInfo {
  name: string
  n_samples: number
  n_features: number
  n_classes: number
  class_distribution: Record<string, number>
  feature_names: string[]
  sample_rows: Record<string, unknown>[]
  missing_values: number
  statistics: Record<string, { mean: number; std: number; min: number; max: number }>
}

export interface BandwidthAnalysisConfig {
  dataset_config: DatasetConfig
  quantum_config: QuantumKernelConfig
  scaling_values: number[]
  include_classical_comparison: boolean
}

export interface ConcentrationAnalysisConfig {
  dataset_config: DatasetConfig
  qubit_counts: number[]
  circuit_depths: number[]
  input_scaling: number
  feature_map_type: string
}

export interface BandwidthResult {
  input_scaling: number
  metrics: PerformanceMetrics
  kernel_statistics: KernelStatistics
  status: string
  error?: string
}

export interface ConcentrationResult {
  n_qubits: number
  circuit_depth: number
  input_scaling: number
  kernel_statistics: KernelStatistics
  metrics: PerformanceMetrics
  kernel_matrix: number[][]
  status: string
  error?: string
}
