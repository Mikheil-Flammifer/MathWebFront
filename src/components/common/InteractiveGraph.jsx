import { useState } from 'react'

export default function InteractiveGraph({ src, title, className, sandbox }) {
  const [visible, setVisible] = useState(false)
  const provider = new URL(src).hostname.endsWith('desmos.com') ? 'Desmos' : 'GeoGebra'

  if (!visible) {
    return (
      <div className="space-y-2 rounded-lg border border-white/10 p-3 text-sm text-chalk-300">
        <p>Loading this graph connects your browser to {provider}, which may use its own cookies.</p>
        <button type="button" className="btn-secondary" onClick={() => setVisible(true)}>Load {provider} graph</button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <iframe src={src} title={title} className={className} sandbox={sandbox} referrerPolicy="no-referrer" />
      <button type="button" className="text-sm text-chalk-300 underline" onClick={() => setVisible(false)}>Hide {provider} graph</button>
    </div>
  )
}
