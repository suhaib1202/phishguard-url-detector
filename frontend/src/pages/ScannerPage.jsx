import React, { useState, useRef, useCallback } from 'react'
import {
  Shield, ShieldAlert, ShieldCheck, Search, AlertTriangle,
  CheckCircle, XCircle, Copy, ExternalLink, ChevronDown,
  ChevronUp, Loader2, Zap, BarChart2, List,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { scanUrl } from '../api.js'
import ConfidenceRing from '../components/ConfidenceRing.jsx'
import FeatureTable from '../components/FeatureTable.jsx'
import BulkScanner from '../components/BulkScanner.jsx'
import { RISK_COLORS, RISK_BG, RISK_BORDER, RISK_GLOW } from '../utils/risk.js'

export default function ScannerPage() {
  const [url,         setUrl]         = useState('')
  const [loading,     setLoading]     = useState(false)
  const [scanning,    setScanning]    = useState(false)
  const [result,      setResult]      = useState(null)
  const [error,       setError]       = useState('')
  const [showFeatures, setShowFeatures] = useState(false)
  const [tab,         setTab]         = useState('single') // single | bulk
  const inputRef = useRef(null)

  const handleScan = useCallback(async (e) => {
    e?.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) { toast.error('Please enter a URL'); return }

    setLoading(true)
    setScanning(true)
    setError('')
    setResult(null)
    setShowFeatures(false)

    // Simulate scan-beam effect
    setTimeout(() => setScanning(false), 1800)

    try {
      const data = await scanUrl(trimmed)
      setResult(data)
      toast.success('Analysis complete!', { icon: '🔍' })
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to reach the API server.'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }, [url])

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setUrl(text)
      toast.success('URL pasted!', { icon: '📋' })
    } catch { toast.error('Clipboard access denied') }
  }

  const copyResult = () => {
    if (!result) return
    const txt = `URL: ${result.url}\nResult: ${result.is_phishing ? 'PHISHING' : 'SAFE'}\nRisk: ${result.risk_level}\nConfidence: ${(result.confidence * 100).toFixed(1)}%`
    navigator.clipboard.writeText(txt)
    toast.success('Copied to clipboard!', { icon: '✅' })
  }

  const riskColor  = result ? RISK_COLORS[result.risk_level]  : ''
  const riskBg     = result ? RISK_BG[result.risk_level]      : ''
  const riskBorder = result ? RISK_BORDER[result.risk_level]  : ''
  const riskGlow   = result ? RISK_GLOW[result.risk_level]    : ''

  const SAMPLE_URLS = [
    'https://www.google.com',
    'http://paypal-secure-login.tk/verify.php?token=abc',
    'https://github.com/openai/gpt-4',
    'http://192.168.1.1/amazon/login?redirect=/checkout',
  ]

  return (
    <div className="space-y-8">

      {/* ── Hero Header ──────────────────────────────────────────────── */}
      <div className="text-center space-y-3 fade-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00d4aa]/10 border border-[#00d4aa]/20 text-[#00d4aa] text-xs font-mono mb-2">
          <Zap size={11} />
          ML-POWERED · 34-FEATURE ANALYSIS
        </div>
        <h1 className="text-4xl font-display font-bold text-white tracking-tight">
          URL Phishing <span className="text-[#00d4aa]">Detector</span>
        </h1>
        <p className="text-[#8b949e] max-w-lg mx-auto text-sm leading-relaxed">
          Paste any URL below to instantly analyse it for phishing patterns
          using our machine learning model trained on 34+ URL features.
        </p>
      </div>

      {/* ── Tab switcher ─────────────────────────────────────────────── */}
      <div className="flex gap-2 p-1 bg-[#161b22] rounded-xl border border-[#21262d] max-w-xs mx-auto fade-up fade-up-1">
        {['single', 'bulk'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all capitalize ${
              tab === t
                ? 'bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/20'
                : 'text-[#8b949e] hover:text-white'
            }`}
          >
            {t === 'single' ? '🔍 Single' : '📋 Bulk'}
          </button>
        ))}
      </div>

      {tab === 'single' ? (
        <>
          {/* ── URL Input Card ─────────────────────────────────────────── */}
          <div className="max-w-3xl mx-auto fade-up fade-up-2">
            <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6 space-y-4">
              <form onSubmit={handleScan} className="space-y-3">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    placeholder="https://example.com/path?query=value"
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-xl px-4 py-4 pr-12 text-sm font-mono text-[#e6edf3] placeholder-[#4a5568] focus:outline-none focus:border-[#00d4aa]/40 focus:ring-2 focus:ring-[#00d4aa]/10 transition-all"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={handlePaste}
                    title="Paste from clipboard"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a5568] hover:text-[#00d4aa] transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-[#00d4aa] to-[#00b4d8] text-[#0d1117] font-display font-bold text-base hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                >
                  {loading
                    ? <><Loader2 size={18} className="animate-spin" /> Analysing…</>
                    : <><Search size={18} /> Analyse URL</>
                  }
                </button>
              </form>

              {/* Sample URLs */}
              <div>
                <p className="text-xs text-[#4a5568] font-mono mb-2">TRY A SAMPLE:</p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_URLS.map(s => (
                    <button
                      key={s}
                      onClick={() => setUrl(s)}
                      className="text-xs px-3 py-1 rounded-full bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-[#00d4aa] hover:border-[#00d4aa]/30 transition-all font-mono truncate max-w-[220px]"
                    >
                      {s.length > 35 ? s.slice(0, 35) + '…' : s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Scanning animation overlay ─────────────────────────────── */}
          {scanning && (
            <div className="max-w-3xl mx-auto">
              <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-8 text-center space-y-4 relative overflow-hidden">
                <div className="scan-beam absolute inset-0 w-full h-full" />
                <div className="relative z-10 space-y-3">
                  <Loader2 size={40} className="animate-spin text-[#00d4aa] mx-auto" />
                  <p className="font-mono text-sm text-[#00d4aa]">SCANNING URL…</p>
                  <div className="space-y-1 text-xs text-[#4a5568] font-mono">
                    {['Extracting 34 URL features', 'Running ML inference', 'Checking heuristics', 'Building threat report'].map((s, i) => (
                      <div key={i} style={{ animationDelay: `${i * 0.35}s` }} className="fade-up opacity-0">
                        <span className="text-[#00d4aa]">▶</span> {s}…
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Error ─────────────────────────────────────────────────── */}
          {error && (
            <div className="max-w-3xl mx-auto bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center gap-3 fade-up">
              <XCircle size={20} className="text-red-400 shrink-0" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* ── Result ────────────────────────────────────────────────── */}
          {result && !scanning && (
            <div className="max-w-3xl mx-auto space-y-4 fade-up">

              {/* Main result card */}
              <div className={`rounded-2xl p-6 ${riskBorder} ${riskGlow} space-y-5`}>
                <div className="flex items-start justify-between gap-4">

                  {/* Icon + verdict */}
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-2xl ${riskBg} flex items-center justify-center shrink-0`}>
                      {result.is_phishing
                        ? <ShieldAlert size={32} className={riskColor} />
                        : <ShieldCheck size={32} className={riskColor} />
                      }
                    </div>
                    <div>
                      <div className={`text-2xl font-display font-bold ${riskColor}`}>
                        {result.is_phishing ? '⚠ PHISHING DETECTED' : '✓ URL APPEARS SAFE'}
                      </div>
                      <div className="text-[#8b949e] text-sm mt-1 font-mono truncate max-w-xs">
                        {result.url.length > 60 ? result.url.slice(0, 60) + '…' : result.url}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${riskBg} ${riskColor} border ${riskBorder}`}>
                          {result.risk_level}
                        </span>
                        <span className="text-[#4a5568] text-xs font-mono">
                          {result.scan_duration_ms}ms · {result.ml_used ? 'ML Model' : 'Rule Engine'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Confidence ring */}
                  <div className="shrink-0">
                    <ConfidenceRing
                      value={result.confidence}
                      isPhishing={result.is_phishing}
                    />
                  </div>
                </div>

                {/* Explanation */}
                <div className="bg-[#0d1117] rounded-xl p-4 text-sm text-[#8b949e] border border-[#21262d]">
                  <span className="font-mono text-xs text-[#4a5568] block mb-1">ANALYSIS</span>
                  {result.explanation}
                </div>

                {/* Red / Green flags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Red flags */}
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-[#4a5568]">🚩 RED FLAGS ({result.red_flags.length})</p>
                    {result.red_flags.length === 0
                      ? <p className="text-xs text-[#4a5568] italic">None detected</p>
                      : result.red_flags.map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-red-400">
                            <XCircle size={13} className="shrink-0 mt-0.5" />
                            {f}
                          </div>
                        ))
                    }
                  </div>

                  {/* Green flags */}
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-[#4a5568]">✅ POSITIVE SIGNALS ({result.green_flags.length})</p>
                    {result.green_flags.length === 0
                      ? <p className="text-xs text-[#4a5568] italic">None detected</p>
                      : result.green_flags.map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-[#00d4aa]">
                            <CheckCircle size={13} className="shrink-0 mt-0.5" />
                            {f}
                          </div>
                        ))
                    }
                  </div>
                </div>

                {/* Heuristic score bar */}
                <div>
                  <div className="flex justify-between text-xs font-mono text-[#4a5568] mb-1">
                    <span>HEURISTIC SCORE</span>
                    <span className={riskColor}>{result.heuristic_score}/10</span>
                  </div>
                  <div className="w-full bg-[#21262d] rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-1000 ${
                        result.heuristic_score >= 7 ? 'bg-red-500' :
                        result.heuristic_score >= 4 ? 'bg-yellow-500' : 'bg-[#00d4aa]'
                      }`}
                      style={{ width: `${result.heuristic_score * 10}%` }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <button onClick={copyResult} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] text-[#8b949e] hover:text-white text-xs transition-all">
                    <Copy size={13} /> Copy Report
                  </button>
                  <a href={result.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] text-[#8b949e] hover:text-white text-xs transition-all">
                    <ExternalLink size={13} /> Open URL
                  </a>
                  <button
                    onClick={() => setShowFeatures(!showFeatures)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262d] text-[#8b949e] hover:text-white text-xs transition-all ml-auto"
                  >
                    <BarChart2 size={13} />
                    {showFeatures ? 'Hide' : 'Show'} Features
                    {showFeatures ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>
              </div>

              {/* Feature table (collapsible) */}
              {showFeatures && (
                <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6 fade-up">
                  <h3 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
                    <List size={15} className="text-[#00d4aa]" /> 34-Feature Breakdown
                  </h3>
                  <FeatureTable features={result.features} />
                </div>
              )}

            </div>
          )}
        </>
      ) : (
        <BulkScanner />
      )}
    </div>
  )
}
