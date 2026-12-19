import Logo from '../common/Logo'

function drawSineGraph(canvas) {
  const ctx = canvas?.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  const centerX = width / 2
  const centerY = height / 2
  const step = width / 10
  const amplitude = height / 4.2
  ctx.clearRect(0, 0, width, height)

  ctx.beginPath()
  for (let x = step / 2; x < width; x += step / 2) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
  }
  for (let y = centerY % (amplitude / 2); y < height; y += amplitude / 2) {
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
  }
  ctx.lineWidth = 1
  ctx.strokeStyle = '#a5b4fc26'
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(centerX, 0)
  ctx.lineTo(centerX, height)
  ctx.moveTo(0, centerY)
  ctx.lineTo(width, centerY)
  ctx.strokeStyle = '#a5b4fc65'
  ctx.stroke()

  ctx.font = '18px monospace'
  ctx.fillStyle = '#a5b4fc'
  ctx.textAlign = 'center'
  ctx.fillText('−2π', centerX - 4 * step, centerY + 26)
  ctx.fillText('−π', centerX - 2 * step, centerY + 26)
  ctx.fillText('π', centerX + 2 * step, centerY + 26)
  ctx.fillText('2π', centerX + 4 * step, centerY + 26)

  const stroke = ctx.createLinearGradient(0, 0, width, 0)
  stroke.addColorStop(0, '#818cf822')
  stroke.addColorStop(0.5, '#c7d2fe')
  stroke.addColorStop(1, '#a5b4fc70')
  ctx.beginPath()
  ctx.moveTo(0, centerY - amplitude * Math.sin(-centerX * Math.PI / (2 * step)))
  for (let x = 1; x <= width; x += 1) {
    const radians = (x - centerX) * Math.PI / (2 * step)
    ctx.lineTo(x, centerY - amplitude * Math.sin(radians))
  }
  ctx.lineWidth = 3
  ctx.strokeStyle = stroke
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(centerX + step, centerY - amplitude, 14, 0, 2 * Math.PI)
  ctx.fillStyle = '#c7d2fe33'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(centerX + step, centerY - amplitude, 5, 0, 2 * Math.PI)
  ctx.fillStyle = '#e0e7ff'
  ctx.fill()
}

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page min-h-dvh bg-[radial-gradient(ellipse_at_top,#1a2140_0%,transparent_72%)] px-5 py-6 sm:px-8 sm:py-9">
      <div className="mx-auto flex min-h-[calc(100dvh_-_3rem)] max-w-6xl flex-col sm:min-h-[calc(100dvh_-_4.5rem)]">
        <header className="mb-8 sm:mb-10">
          <Logo />
        </header>

        <div className="my-auto grid overflow-hidden rounded-3xl border border-plasma-200/15 bg-space-900 shadow-[0_24px_80px_-36px_rgba(0,0,0,.85)] lg:grid-cols-[1fr_1.08fr]">
          <main className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:col-start-2 lg:row-start-1 lg:px-12">
            <div className="w-full max-w-sm">
              <h1 className="text-3xl tracking-tight sm:text-[2.5rem]">{title}</h1>
              <p className="mt-3 break-words text-sm text-chalk-400 sm:text-base">{subtitle}</p>
              <div className="mt-7 [&_.btn-primary]:bg-plasma-600 [&_.btn-primary:hover]:bg-plasma-700 [&_.input-hint]:text-chalk-400">{children}</div>
              {footer && (
                <div className="mt-7 border-t border-space-500 pt-5 text-center text-sm text-chalk-400">
                  {footer}
                </div>
              )}
            </div>
          </main>

          <aside className="hidden min-w-0 flex-col justify-center gap-9 border-r border-plasma-200/15 bg-[radial-gradient(ellipse_at_65%_25%,#292f61_0%,#141b37_75%)] p-10 lg:col-start-1 lg:row-start-1 lg:flex xl:p-12">
            <figure aria-hidden="true" className="relative overflow-hidden rounded-2xl border border-plasma-200/20 bg-space-950/35">
              <span className="absolute left-4 top-4 rounded-md border border-plasma-200/20 bg-space-900 px-2.5 py-1 font-mono text-xs text-plasma-200">
                y = sin x
              </span>
              <canvas ref={drawSineGraph} width={640} height={440} className="block h-auto w-full" />
            </figure>
            <div>
              <h2 className="max-w-sm text-3xl leading-tight xl:text-4xl">Build your math skills at your pace.</h2>
              <p className="mt-3 max-w-xs text-sm text-chalk-300">Practice problems, video lessons, and guided quests in one place.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
