import React, { useState } from 'react'
import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { Shield, Activity, Clock, Menu, X, Zap } from 'lucide-react'
import { Toaster } from 'react-hot-toast'
import ScannerPage from './pages/ScannerPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'

const NAV_LINKS = [
  { to: '/',          label: 'Scanner',   icon: Shield },
  { to: '/dashboard', label: 'Dashboard', icon: Activity },
  { to: '/history',   label: 'History',   icon: Clock },
]

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen grid-bg flex flex-col">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#161b22',
            color: '#e6edf3',
            border: '1px solid #21262d',
            fontFamily: 'Inter, sans-serif',
          },
        }}
      />

      {/* ── Top Nav ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[#21262d] bg-[#0d1117]/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00d4aa] to-[#00b4d8] flex items-center justify-center">
                  <Shield size={18} className="text-[#0d1117]" />
                </div>
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#00d4aa] border-2 border-[#0d1117] animate-pulse" />
              </div>
              <div>
                <span className="font-display font-700 text-lg tracking-tight text-white">
                  Phish<span className="text-[#00d4aa]">Guard</span>
                </span>
                <div className="text-[10px] text-[#8b949e] font-mono leading-none">
                  ML-POWERED DETECTOR
                </div>
              </div>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/20'
                        : 'text-[#8b949e] hover:text-white hover:bg-[#21262d]'
                    }`
                  }
                >
                  <Icon size={15} />
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* Status badge */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#21262d] bg-[#161b22]">
              <Zap size={12} className="text-[#00d4aa]" />
              <span className="text-xs text-[#8b949e] font-mono">API ONLINE</span>
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg text-[#8b949e] hover:text-white hover:bg-[#21262d]"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#21262d] bg-[#0d1117] px-4 py-3 space-y-1">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#00d4aa]/10 text-[#00d4aa]'
                      : 'text-[#8b949e] hover:text-white hover:bg-[#21262d]'
                  }`
                }
              >
                <Icon size={15} />
                {label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* ── Page Content ────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/"          element={<ScannerPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/history"   element={<HistoryPage />} />
        </Routes>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-[#21262d] py-4 text-center">
        <p className="text-xs text-[#8b949e] font-mono">
          PhishGuard v1.0 · ML-Powered · 34-Feature Analysis ·
          <span className="text-[#00d4aa]"> Built for Security</span>
        </p>
      </footer>
    </div>
  )
}
