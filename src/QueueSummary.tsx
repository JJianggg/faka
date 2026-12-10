import { useEffect, useRef, useState } from 'react'
import { Layers3, RefreshCw } from 'lucide-react'
import { getQueueCount } from './api'

export function QueueSummary() {
  const [count, setCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const refresh = useRef<() => void>(() => {})

  useEffect(() => {
    let controller: AbortController | null = null
    let timer: ReturnType<typeof setTimeout>
    async function load() {
      if (controller) return
      clearTimeout(timer)
      const request = new AbortController()
      controller = request
      setLoading(true)
      try {
        const nextCount = await getQueueCount(request.signal)
        if (request.signal.aborted) return
        setCount(nextCount)
        setFailed(false)
      } catch {
        if (!request.signal.aborted) setFailed(true)
      } finally {
        controller = null
        if (!request.signal.aborted) {
          setLoading(false)
          timer = setTimeout(load, 30_000)
        }
      }
    }
    refresh.current = load
    void load()
    return () => {
      clearTimeout(timer)
      controller?.abort()
    }
  }, [])

  return (
    <div className="queue-summary">
      <div className="queue-top">
        <span className="queue-label"><Layers3 size={17} /> 全站队列</span>
        <button
          className="queue-refresh"
          type="button"
          title="刷新队列数量"
          aria-label="刷新队列数量"
          disabled={loading}
          onClick={() => refresh.current()}
        >
          <RefreshCw size={16} className={loading ? 'spinning' : undefined} />
        </button>
      </div>
      <div className="queue-bottom" role="status">
        <span className="queue-count">{count?.toLocaleString('zh-CN') ?? '—'}</span>
        <span>{failed ? (count === null ? '获取失败' : '上次获取') : '等待及处理中'}</span>
      </div>
    </div>
  )
}
