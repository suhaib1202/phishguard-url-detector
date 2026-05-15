import React, { useState } from 'react'
import { Upload, Loader2, ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { bulkScan } from '../api.js'
import { RISK_COLORS, RISK_BG } from '../utils/risk.js'

export default function BulkScanner() {
  const [text,    setText]    = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)

  const handleBulkScan = async () => {
    const urls = text.split('\n').map(u => u.trim()).filter(Boolean)
    if (urls.length === 0) { toast.error('Enter at least one URL'); return }
    if (urls.length > 20) { toast.error('Max 20 URLs at once'); return }

    setLoading(true)
    setResults(null)
    try {
      const data = await bulkScan(urls)
      setResults(data)
      toast.success(`Scanned ${data.total} URLs — ${data.phishing} threats found!`, { icon: '🔍' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Bulk scan failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 fade-up">
      <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-mono text-[#4a5568] mb-2">
            ENTER URLs (one per line, max 20)
          </label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={8}
            placeholder={`https://www.google.com\nhttp://paypal-secure.tk/login\nhttps://github.com/openai`}
            className="w-full bg-[#0d1117] border border-[#21262d] rounded-xl px-4 py-3 text-sm font-mono text-[#e6edf3] placeholder-[#4a5568] focus:outline-none focus:border-[#00d4aa]/40 resize-none"
            disabled={loading}
          />
        </div>

        <button
          onClick={handleBulkScan}
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00d4aa] to-[#00b4d8] text-[#0d1117] font-display font-bold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading
            ? <><Loader2 size={16} className="animate-spin" /> Scanning…</>
            : <><Upload size={16} /> Scan All URLs</>
          }
        </button>
      </div>

      {results && (
        <div className="space-y-4 fade-up">
          {/* Summary bar */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Scanned', value: results.total,    color: 'text-white' },
              { label: 'Threats Found', value: results.phishing, color: 'text-red-400' },
              { label: 'Safe URLs',     value: results.safe,     color: 'text-[#00d4aa]' },
            ].map(s => (
              <div key={s.label} className="bg-[#161b22] border border-[#21262d] rounded-xl p-4 text-center">
                <div className={`text-2xl font-display font-bold ${s.color}`}>{s.value}</div>
                <div className="text-[10px] text-[#4a5568] font-mono mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Results list */}
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#21262d]">
              <span className="text-xs font-mono text-[#4a5568]">SCAN RESULTS</span>
            </div>
            <div className="divide-y divide-[#21262d] max-h-96 overflow-auto">
              {results.results.map((r, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3 hover:bg-[#0d1117]/50 transition-colors">
                  {r.is_phishing
                    ? <ShieldAlert size={16} className="text-red-400 shrink-0" />
                    : <ShieldCheck size={16} className="text-[#00d4aa] shrink-0" />
                  }
                  <span className="font-mono text-xs text-[#8b949e] truncate flex-1">{r.url}</span>
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${RISK_BG[r.risk_level]} ${RISK_COLORS[r.risk_level]}`}>
                    {r.risk_level}
                  </span>
                  <span className="text-xs text-[#4a5568] font-mono w-12 text-right">
                    {Math.round((r.confidence || 0) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
