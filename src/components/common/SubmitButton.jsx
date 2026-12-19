export default function SubmitButton({ loading, disabled, children, className = '', ...props }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      className={`btn-primary w-full py-3 mobile-padding touch-target no-zoom ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <span aria-hidden="true" className="spinner-sm border-white/30 border-t-white" />
          <span className="sr-only">{children}</span>
        </>
      ) : children}
    </button>
  )
}
