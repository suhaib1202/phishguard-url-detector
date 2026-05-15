import React from 'react'
import { RISK_HEX } from '../utils/risk.js'

export default function ConfidenceRing({ value, isPhishing }) {
  const pct       = Math.round(value * 100)
  const radius    = 40
  const circ      = 2 * Math.PI * radius
  const dash      = circ * (1 - value)
  const riskKey   = !isPhishing ? (value < 0.3 ? 'SAFE' : 'LOW') :
                    value < 0.6 ? 'MEDIUM' : value < 0.85 ? 'HIGH' : 'CRITICAL'
  const color     = RISK_HEX[riskKey]

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="-rotate-90" width="96" height="96" viewBox="0 0 96 96">
        {/* Track */}
        <circle
          cx="48" cy="48" r={radius}
          fill="none"
          stroke="#21262d"
          strokeWidth="8"
        />
        {/* Fill */}
        <circle
          cx="48" cy="48" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dash}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-display font-bold" style={{ color }}>
          {pct}%
        </span>
        <span className="text-[9px] font-mono text-[#4a5568] leading-none">
          CONFIDENCE
        </span>
      </div>
    </div>
  )
}
