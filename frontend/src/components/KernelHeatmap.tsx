import { useMemo } from 'react'

interface KernelHeatmapProps {
  matrix: number[][]
  title?: string
  size?: number
}

function interpolateColor(value: number): string {
  // 0 -> deep blue, 0.5 -> mid purple, 1 -> bright cyan
  const r = Math.round(11 + value * (67 - 11))
  const g = Math.round(16 + value * (217 - 16))
  const b = Math.round(32 + value * (230 - 32))
  return `rgb(${r},${g},${b})`
}

export default function KernelHeatmap({ matrix, title, size = 320 }: KernelHeatmapProps) {
  const n = matrix.length
  if (n === 0) return null

  const cellSize = Math.floor(size / n)
  const actualSize = cellSize * n

  const { min, max } = useMemo(() => {
    let mn = Infinity, mx = -Infinity
    for (const row of matrix) {
      for (const v of row) {
        if (v < mn) mn = v
        if (v > mx) mx = v
      }
    }
    return { min: mn, max: mx }
  }, [matrix])

  const range = max - min || 1

  return (
    <div className="flex flex-col items-center gap-3">
      {title && <p className="text-xs font-medium text-text-secondary">{title}</p>}
      <div className="relative">
        <svg width={actualSize} height={actualSize} style={{ display: 'block' }}>
          {matrix.map((row, i) =>
            row.map((val, j) => {
              const normalized = (val - min) / range
              return (
                <rect
                  key={`${i}-${j}`}
                  x={j * cellSize}
                  y={i * cellSize}
                  width={cellSize}
                  height={cellSize}
                  fill={interpolateColor(normalized)}
                  opacity={0.9}
                >
                  <title>{`K[${i},${j}] = ${val.toFixed(4)}`}</title>
                </rect>
              )
            })
          )}
        </svg>
        {/* Color scale legend */}
        <div className="mt-2 flex items-center gap-2 text-xs font-mono text-text-secondary">
          <span>{min.toFixed(3)}</span>
          <div
            className="flex-1 h-2 rounded"
            style={{
              background: 'linear-gradient(90deg, rgb(11,16,32), rgb(139,124,255), rgb(67,217,230))'
            }}
          />
          <span>{max.toFixed(3)}</span>
        </div>
      </div>
    </div>
  )
}
