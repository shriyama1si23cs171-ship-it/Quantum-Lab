import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import DatasetExplorer from './pages/DatasetExplorer'
import QuantumKernel from './pages/QuantumKernel'
import BandwidthAnalysis from './pages/BandwidthAnalysis'
import ConcentrationAnalysis from './pages/ConcentrationAnalysis'
import ClassicalBaselines from './pages/ClassicalBaselines'
import ModelComparison from './pages/ModelComparison'
import ExperimentManagement from './pages/ExperimentManagement'
import Reports from './pages/Reports'

export default function App() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/datasets" element={<DatasetExplorer />} />
        <Route path="/quantum-kernel" element={<QuantumKernel />} />
        <Route path="/bandwidth" element={<BandwidthAnalysis />} />
        <Route path="/concentration" element={<ConcentrationAnalysis />} />
        <Route path="/classical" element={<ClassicalBaselines />} />
        <Route path="/comparison" element={<ModelComparison />} />
        <Route path="/experiments" element={<ExperimentManagement />} />
        <Route path="/experiments/:id" element={<ExperimentManagement />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </MainLayout>
  )
}
