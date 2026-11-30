import { useEffect, useRef } from 'react'
import type { Storage } from '../game/storage'

interface StoragePopupProps {
  storage: Storage
  onClose: () => void
}

export function StoragePopup({ storage, onClose }: StoragePopupProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="popup-layer">
      <button type="button" className="popup-backdrop" aria-label="보관함 닫기" onClick={onClose} />
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="storage-popup-title"
      >
        <div className="popup-header">
          <h2 id="storage-popup-title">{storage.name}</h2>
          <button ref={closeRef} type="button" className="popup-close" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="popup-body">
          <p className="popup-note">이 건물에 있는 항목만 표시됩니다.</p>
          {storage.stacks.length === 0 ? (
            <p className="popup-empty">저장된 항목이 없습니다.</p>
          ) : (
            <ul className="storage-list">
              {storage.stacks.map((stack) => (
                <li key={stack.id} className="storage-row">
                  <span className="storage-label">
                    <i className={`storage-swatch swatch-${stack.id}`} aria-hidden="true" />
                    {stack.name}
                  </span>
                  <span className="storage-count">{stack.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
