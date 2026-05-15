import React, { useState } from 'react'

const DESCRIPTIONS = {
  url_length:        'Total URL character length',
  domain_length:     'Domain portion length',
  path_length:       'URL path length',
  query_length:      'Query string length',
  num_dots:          'Number of dots',
  num_hyphens:       'Number of hyphens',
  num_underscores:   'Number of underscores',
  num_slashes:       'Forward slashes count',
  num_question:      'Question marks count',
  num_equal:         'Equal signs count',
  num_at:            '@ symbol (hides true domain)',
  num_ampersand:     'Ampersands in URL',
  num_percent:       'Percent-encoded chars',
  num_digits:        'Total digit count',
  digit_ratio:       'Digit ratio (0–1)',
  letter_ratio:      'Letter ratio (0–1)',
  is_https:          'Uses HTTPS',
  has_ip_in_host:    'IP address as hostname',
  num_subdomains:    'Subdomain depth',
  has_prefix_suffix: 'Hyphen tricks in domain',
  suspicious_tld:    'Suspicious TLD',
  is_shortener:      'URL shortener detected',
  phish_kw_count:    'Phishing keyword hits',
  brand_in_sub:      'Brand name in subdomain',
  brand_in_path:     'Brand name in path',
  url_entropy:       'URL Shannon entropy',
  domain_entropy:    'Domain Shannon entropy',
  double_slash_path: 'Double slash in path',
  port_in_url:       'Non-standard port',
  has_encoded_chars: 'URL-encoded chars',
  has_obfuscation:   'Hex / encoding tricks',
  excessive_dots:    'More than 5 dots',
  long_url:          'URL length > 75',
  very_long_url:     'URL length > 150',
  heuristic_score:   'Composite red-flag score',
}

const RED_FLAGS = [
  'has_ip_in_host', 'num_at', 'suspicious_tld', 'is_shortener',
  'brand_in_sub', 'has_prefix_suffix', 'phish_kw_count', 'has_obfuscation',
  'double_slash_path', 'port_in_url', 'very_long_url', 'excessive_dots',
]

export default function FeatureTable({ features }) {
  const [filter, setFilter] = useState('all')

  const entries = Object.entries(features)
  const filtered = filter === 'flagged'
    ? entries.filter(([k, v]) => RED_FLAGS.includes(k) && v > 0)
    : entries

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {['all', 'flagged'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-lg text-xs font-mono transition-all capitalize ${
              filter === f
                ? 'bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/20'
                : 'text-[#4a5568] hover:text-[#8b949e]'
            }`}
          >
            {f === 'all' ? `All (${entries.length})` : `Flagged (${entries.filter(([k,v]) => RED_FLAGS.includes(k) && v > 0).length})`}
          </button>
        ))}
      </div>

      <div className="overflow-auto rounded-xl border border-[#21262d] max-h-96">
        <table className="w-full text-xs">
          <thead className="bg-[#0d1117] sticky top-0">
            <tr>
              <th className="text-left px-4 py-3 text-[#4a5568] font-mono font-normal">FEATURE</th>
              <th className="text-left px-4 py-3 text-[#4a5568] font-mono font-normal">DESCRIPTION</th>
              <th className="text-right px-4 py-3 text-[#4a5568] font-mono font-normal">VALUE</th>
              <th className="text-right px-4 py-3 text-[#4a5568] font-mono font-normal">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#21262d]">
            {filtered.map(([key, value]) => {
              const isSuspicious = RED_FLAGS.includes(key) && value > 0
              return (
                <tr key={key} className="hover:bg-[#0d1117]/50 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-[#8b949e]">{key}</td>
                  <td className="px-4 py-2.5 text-[#4a5568]">
                    {DESCRIPTIONS[key] || '—'}
                  </td>
                  <td className={`px-4 py-2.5 text-right font-mono font-bold ${isSuspicious ? 'text-red-400' : 'text-[#00d4aa]'}`}>
                    {typeof value === 'number' && value % 1 !== 0 ? value.toFixed(4) : value}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {isSuspicious
                      ? <span className="px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">⚠ flagged</span>
                      : <span className="text-[#4a5568]">—</span>
                    }
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
