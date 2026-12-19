export default function StatusBox({ loading, error, empty, emptyText, onRetry, emptyAction }) {
  if (loading) return <div className="status">불러오는 중…</div>
  if (error) {
    return (
      <div className="status status--error">
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="btn btn--outline btn--sm" onClick={onRetry}>
            다시 시도
          </button>
        )}
      </div>
    )
  }
  if (empty) {
    return (
      <div className="status">
        <p>{emptyText}</p>
        {emptyAction}
      </div>
    )
  }
  return null
}
