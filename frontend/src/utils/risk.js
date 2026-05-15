export const RISK_COLORS = {
  SAFE:     'text-[#00d4aa]',
  LOW:      'text-green-400',
  MEDIUM:   'text-yellow-400',
  HIGH:     'text-red-400',
  CRITICAL: 'text-[#ff3366]',
}

export const RISK_BG = {
  SAFE:     'bg-[#00d4aa]/10',
  LOW:      'bg-green-400/10',
  MEDIUM:   'bg-yellow-400/10',
  HIGH:     'bg-red-400/10',
  CRITICAL: 'bg-[#ff3366]/10',
}

export const RISK_BORDER = {
  SAFE:     'border border-[#00d4aa]/20',
  LOW:      'border border-green-400/20',
  MEDIUM:   'border border-yellow-400/20',
  HIGH:     'border border-red-400/30',
  CRITICAL: 'border border-[#ff3366]/30',
}

export const RISK_GLOW = {
  SAFE:     'glow-safe',
  LOW:      '',
  MEDIUM:   'glow-warning',
  HIGH:     'glow-danger',
  CRITICAL: 'glow-danger',
}

export const RISK_HEX = {
  SAFE:     '#00d4aa',
  LOW:      '#4ade80',
  MEDIUM:   '#fbbf24',
  HIGH:     '#f87171',
  CRITICAL: '#ff3366',
}

export const riskFromConfidence = (conf, isPhishing) => {
  if (!isPhishing) return conf < 0.3 ? 'SAFE' : 'LOW'
  if (conf < 0.6)  return 'MEDIUM'
  if (conf < 0.85) return 'HIGH'
  return 'CRITICAL'
}