import { useEffect, useRef, useState } from 'react'
import { changeOrder, checkOrder, messageOf } from './api'
import type { Operation, Order, Verification } from './api'
import { isPending, submissionVerificationMessage } from './order'

type Activity = 'check' | Operation

interface Notice {
  tone: 'success' | 'error'
  message: string
}

const pollInterval = 10_000
const successMessages: Record<Operation, string> = {
  submit: '排单已受理，正在查询订单进度。',
  cancel: '取消排队成功。',
  rebind: '重绑请求已受理，请查看订单状态。',
}

export function useManualOrder() {
  const [lookup, setLookup] = useState<{ cdkey: string; order: Order } | null>(null)
  const [activity, setActivity] = useState<Activity | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [verification, setVerification] = useState<Verification | null>(null)
  const [refreshRequired, setRefreshRequired] = useState(false)
  const [refreshError, setRefreshError] = useState('')
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const currentRequest = useRef<AbortController | null>(null)
  const pollingRequest = useRef<AbortController | null>(null)

  const cdkey = lookup?.cdkey
  const shouldPoll = refreshRequired || Boolean(lookup && isPending(lookup.order))

  useEffect(() => {
    if (!cdkey || !shouldPoll || activity) return

    const controller = new AbortController()
    pollingRequest.current = controller
    let timer: ReturnType<typeof setTimeout>
    const refresh = async () => {
      try {
        const order = await checkOrder(cdkey, controller.signal)
        if (controller.signal.aborted) return
        setLookup({ cdkey, order })
        setRefreshRequired(false)
        setRefreshError('')
        if (order.status !== -3) setVerification(null)
        if (!isPending(order)) return
      } catch (error) {
        if (controller.signal.aborted) return
        setRefreshError(messageOf(error))
      }
      timer = setTimeout(refresh, pollInterval)
    }
    timer = setTimeout(refresh, pollInterval)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [activity, cdkey, shouldPoll])

  useEffect(() => () => currentRequest.current?.abort(), [])

  function reset() {
    pollingRequest.current?.abort()
    setLookup(null)
    setNotice(null)
    setVerification(null)
    setRefreshRequired(false)
    setRefreshError('')
    setCooldownUntil(0)
  }

  async function run(action: Activity, key: string, sessionInfo = '') {
    if (currentRequest.current) return
    pollingRequest.current?.abort()
    const controller = new AbortController()
    currentRequest.current = controller
    setActivity(action)
    setNotice(null)
    setRefreshError('')

    try {
      if (action !== 'check') {
        try {
          const result = await changeOrder(action, key, sessionInfo, controller.signal)
          if (controller.signal.aborted) return
          const data = result.data || undefined
          if (action === 'rebind' && result.code === 'rebind.cooldown') {
            const retryAfter = data?.retry_after
            const seconds = typeof retryAfter === 'number' && Number.isFinite(retryAfter)
              ? Math.max(0, retryAfter) : 30
            setCooldownUntil(Date.now() + seconds * 1000)
          }
          if (action === 'rebind' && (data?.kyc_status || data?.kyc_verification_url)) {
            setVerification({
              kyc_status: data.kyc_status,
              kyc_verification_url: data.kyc_verification_url,
            })
          }

          const fallback = result.success ? successMessages[action] : '操作未成功，请根据卡密状态处理。'
          const isGenericMessage = !result.msg || /^(ok|success)$/i.test(result.msg)
          const verificationMessage = action === 'submit' && !result.success
            ? submissionVerificationMessage(result.code, data?.kyc_status)
            : undefined
          const message = verificationMessage ?? (isGenericMessage ? fallback : result.msg)
          setNotice({
            tone: result.success ? 'success' : 'error',
            message: sessionInfo ? message.replaceAll(sessionInfo, '••••••') : message,
          })
        } catch (error) {
          if (controller.signal.aborted) return
          setNotice({ tone: 'error', message: `${messageOf(error)}正在核对订单状态。` })
        }
      }

      try {
        const order = await checkOrder(key, controller.signal)
        if (controller.signal.aborted) return
        setLookup({ cdkey: key, order })
        setRefreshRequired(false)
        if (order.status !== -3) setVerification(null)
      } catch (error) {
        if (controller.signal.aborted) return
        if (action === 'check' && !lookup) {
          setNotice({ tone: 'error', message: messageOf(error) })
        } else {
          setRefreshRequired(true)
          setRefreshError(messageOf(error))
        }
      }
    } finally {
      currentRequest.current = null
      if (!controller.signal.aborted) setActivity(null)
    }
  }

  return {
    order: lookup?.order ?? null,
    activity,
    notice,
    verification,
    refreshRequired,
    refreshError,
    cooldownUntil,
    reset,
    run,
  }
}
