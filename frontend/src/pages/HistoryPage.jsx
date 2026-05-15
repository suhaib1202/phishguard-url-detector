import React, { useEffect, useState, useCallback } from 'react'
import {
  Clock, ShieldAlert, ShieldCheck, Trash2, ChevronLeft,
  ChevronRight, Loader2, AlertTriangle, Search, RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getHistory, deleteRecord } from '../api.js'
import { RISK_COLORS, RISK_BG, RISK_BORDER } from '../utils/risk.js'

const RISK_FILTERS = ['ALL', 'SAFE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const fmt = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso + 'Z')
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function HistoryPage() {
  const [records, setRecords] = useState([])
  const [total,   setTotal]   = useState(0)
  const [pages,   setPages]   = useState(1)
  const [page,    setPage]    = useState(1)
  const [risk,    setRisk]    = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getHistory(page, 12, risk === 'ALL' ? null : risk)
      setRecords(data.records)
      setTotal(data.total)
      setPages(data.pages)
    } catch {
      toast.error('Failed to load history')
    } finally {
      setLoading(false)
    }
  }, [page, risk])

  useEffect(() => { load() }, [load])

  const handleDelete = async (id) => {
    setDeleting(id)
    try {
      await deleteRecord(id)
      toast.success('Record deleted')
      load()
    } catch {
      toast.error('Failed to delete record')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Clock size={22} className="text-[#00d4aa]" /> Scan History
          </h1>
          <p className="text-[#4a5568] text-sm mt-1">
            {total.toLocaleString()} total scan{total !== 1 ? 's' : ''} recorded
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-white text-sm transition-all"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Risk filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {RISK_FILTERS.map(r => (
          <button
            key={r}
            onClick={() => { setRisk(r); setPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
              risk === r
                ? `${RISK_BG[r] || 'bg-[#21262d]'} ${RISK_COLORS[r] || 'text-white'} ${RISK_BORDER[r] || 'border-[#21262d]'} border`
                : 'text-[#4a5568] hover:text-[#8b949e] bg-[#161b22] border border-[#21262d]'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 size={32} className="animate-spin text-[#00d4aa]" />
        </div>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
          <Search size={40} className="text-[#30363d]" />
          <p className="text-[#4a5568]">No scan records found.</p>
          <p className="text-xs text-[#30363d]">Go to the Scanner tab and analyse a URL.</p>
        </div>
      ) : (
        <div className="bg-[#161b22] border border-[#21262d] rounded-2xl overflow-hidden fade-up">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#0d1117] border-b border-[#21262d]">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-mono text-[#4a5568]">#</th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-[#4a5568]">URL</th>
                  <th className="text-center px-4 py-3 text-xs font-mono text-[#4a5568]">VERDICT</th>
                  <th className="text-center px-4 py-3 text-xs font-mono text-[#4a5568]">RISK</th>
                  <th className="text-center px-4 py-3 text-xs font-mono text-[#4a5568]">CONFIDENCE</th>
                  <th className="text-center px-4 py-3 text-xs font-mono text-[#4a5568]">SCORE</th>
                  <th className="text-left px-4 py-3 text-xs font-mono text-[#4a5568]">SCANNED AT</th>
                  <th className="text-center px-4 py-3 text-xs font-mono text-[#4a5568]">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262d]">
                {records.map(r => (
                  <tr key={r.id} className="hover:bg-[#0d1117]/40 transition-colors group">
                    <td className="px-5 py-3 text-[#30363d] font-mono text-xs">{r.id}</td>
                    <td className="px-5 py-3 max-w-xs">
                      <div className="truncate font-mono text-xs text-[#8b949e]" title={r.url}>
                        {r.url}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {r.is_phishing
                        ? <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs">
                            <ShieldAlert size={11} /> Phishing
                          </div>
                        : <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/20 text-xs">
                            <ShieldCheck size={11} /> Safe
                          </div>
                      }
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${RISK_BG[r.risk_level] || ''} ${RISK_COLORS[r.risk_level] || 'text-white'}`}>
                        {r.risk_level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs text-[#8b949e]">
                      {Math.round(r.confidence * 100)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-12 bg-[#21262d] rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${r.heuristic_score >= 7 ? 'bg-red-500' : r.heuristic_score >= 4 ? 'bg-yellow-500' : 'bg-[#00d4aa]'}`}
                            style={{ width: `${r.heuristic_score * 10}%` }}
                          />
                        </div>
                        <span className="text-xs text-[#4a5568] font-mono">{r.heuristic_score}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4a5568] font-mono whitespace-nowrap">
                      {fmt(r.created_at)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDelete(r.id)}
                        disabled={deleting === r.id}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 text-[#4a5568] hover:text-red-400 transition-all"
                      >
                        {deleting === r.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : <Trash2 size={13} />
                        }
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-[#21262d]">
              <span className="text-xs text-[#4a5568] font-mono">
                Page {page} of {pages} · {total} records
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg bg-[#21262d] text-[#8b949e] hover:text-white disabled:opacity-40 transition-all"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                  const n = i + 1
                  return (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`w-7 h-7 rounded-lg text-xs font-mono transition-all ${
                        page === n
                          ? 'bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/20'
                          : 'text-[#4a5568] hover:text-white hover:bg-[#21262d]'
                      }`}
                    >
                      {n}
                    </button>
                  )
                })}
                <button
                  onClick={() => setPage(p => Math.min(pages, p + 1))}
                  disabled={page === pages}
                  className="p-1.5 rounded-lg bg-[#21262d] text-[#8b949e] hover:text-white disabled:opacity-40 transition-all"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
