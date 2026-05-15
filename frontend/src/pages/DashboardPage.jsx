import React, { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts'
import { Activity, Shield, AlertTriangle, TrendingUp, RefreshCw, Loader2 } from 'lucide-react'
import { getStats } from '../api.js'
import { RISK_HEX } from '../utils/risk.js'

const StatCard = ({ label, value, sub, color = 'text-white', icon: Icon, iconColor }) => (
  <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-5 space-y-3 hover:border-[#30363d] transition-colors">
    <div className="flex items-center justify-between">
      <span className="text-xs font-mono text-[#4a5568]">{label}</span>
      {Icon && <Icon size={16} className={iconColor || 'text-[#4a5568]'} />}
    </div>
    <div className={`text-3xl font-display font-bold ${color}`}>{value}</div>
    {sub && <div className="text-xs text-[#4a5568]">{sub}</div>}
  </div>
)

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#161b22] border border-[#21262d] rounded-lg p-3 text-xs font-mono">
      <p className="text-[#8b949e] mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setStats(await getStats())
    } catch {
      setError('Failed to load stats. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-80 gap-4">
      <Loader2 size={36} className="animate-spin text-[#00d4aa]" />
      <p className="text-[#4a5568] font-mono text-sm">Loading dashboard…</p>
    </div>
  )

  if (error) return (
    <div className="max-w-lg mx-auto mt-20 text-center space-y-4">
      <AlertTriangle size={40} className="text-yellow-400 mx-auto" />
      <p className="text-[#8b949e]">{error}</p>
      <button onClick={load} className="px-4 py-2 rounded-lg bg-[#21262d] text-sm text-white hover:bg-[#30363d] transition-colors">
        Retry
      </button>
    </div>
  )

  // Pie chart data
  const riskPieData = Object.entries(stats.risk_breakdown || {}).map(([name, value]) => ({
    name, value, color: RISK_HEX[name] || '#8b949e',
  }))

  // Daily trend
  const trendData = (stats.daily_trend || []).map(d => ({
    day: d.day?.slice(5) || '',   // MM-DD
    total: d.total,
    phishing: d.phishing,
    safe: (d.total || 0) - (d.phishing || 0),
  }))

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Dashboard</h1>
          <p className="text-[#4a5568] text-sm mt-1">Real-time threat intelligence overview</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-white text-sm transition-all"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 fade-up">
        <StatCard
          label="TOTAL SCANS"
          value={stats.total.toLocaleString()}
          icon={Activity}
          iconColor="text-[#00d4aa]"
          color="text-white"
          sub="All-time"
        />
        <StatCard
          label="THREATS FOUND"
          value={stats.phishing.toLocaleString()}
          icon={AlertTriangle}
          iconColor="text-red-400"
          color="text-red-400"
          sub={`${stats.phishing_rate}% phishing rate`}
        />
        <StatCard
          label="SAFE URLs"
          value={stats.safe.toLocaleString()}
          icon={Shield}
          iconColor="text-[#00d4aa]"
          color="text-[#00d4aa]"
          sub="Clean"
        />
        <StatCard
          label="AVG CONFIDENCE"
          value={`${Math.round(stats.avg_confidence * 100)}%`}
          icon={TrendingUp}
          iconColor="text-yellow-400"
          color="text-yellow-400"
          sub="On phishing detections"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 fade-up fade-up-2">

        {/* Risk breakdown pie */}
        <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6">
          <h2 className="text-sm font-display font-semibold text-white mb-6 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#00d4aa]" />
            Risk Level Breakdown
          </h2>
          {riskPieData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-[#4a5568] text-sm">
              No data yet — scan some URLs first!
            </div>
          ) : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="60%" height={180}>
                <PieChart>
                  <Pie
                    data={riskPieData}
                    cx="50%" cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {riskPieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {riskPieData.map(d => (
                  <div key={d.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                      <span className="text-xs text-[#8b949e] font-mono">{d.name}</span>
                    </div>
                    <span className="text-xs font-bold text-white">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 7-day trend */}
        <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6">
          <h2 className="text-sm font-display font-semibold text-white mb-6 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-yellow-400" />
            7-Day Scan Trend
          </h2>
          {trendData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-[#4a5568] text-sm">
              No data yet — scan some URLs first!
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                <XAxis dataKey="day" tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#8b949e' }} />
                <Line type="monotone" dataKey="total"    stroke="#8b949e"  strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="phishing" stroke="#ff3366"  strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="safe"     stroke="#00d4aa"  strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bar chart: risk totals */}
      {riskPieData.length > 0 && (
        <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6 fade-up fade-up-3">
          <h2 className="text-sm font-display font-semibold text-white mb-6 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-400" />
            Scan Volume by Risk Level
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={riskPieData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis dataKey="name" tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {riskPieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 fade-up fade-up-4">
        {[
          { title: '34 Features',  desc: 'URL structural, entropy, keyword, and heuristic signals extracted per scan',      icon: '🔬' },
          { title: 'ML Model',     desc: 'Random Forest trained on 1,600+ URLs with 5-fold cross-validation and ROC-AUC',  icon: '🌲' },
          { title: 'Rule Engine',  desc: 'Hard-coded instant rules for IP hosts, @ symbols, shorteners, and brand abuse',    icon: '⚡' },
        ].map(c => (
          <div key={c.title} className="bg-[#161b22] border border-[#21262d] rounded-2xl p-5 space-y-2">
            <div className="text-2xl">{c.icon}</div>
            <div className="text-sm font-display font-semibold text-white">{c.title}</div>
            <div className="text-xs text-[#4a5568] leading-relaxed">{c.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
