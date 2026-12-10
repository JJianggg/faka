const apiHost = 'redeemgpt.com'
const baseUrl = `https://${apiHost}/api/manual`

export interface Verification {
  kyc_status?: string
  kyc_verification_url?: string
}

export interface Order extends Verification {
  status: number | null
  available: boolean
  app?: string
  gift_alias?: string
  status_label?: string
  account_email?: string
  blocked_email?: string
  user_id?: string
  queue_position?: number | null
  created_at?: string | null
  updated_at?: string | null
  update_at?: string | null
  rebind_state?: string
}

interface ActionData extends Verification {
  retry_after?: number
}

interface Envelope<T> {
  success: boolean
  msg: string
  data?: T | ''
  code?: string
}

export type Operation = 'submit' | 'cancel' | 'rebind'

async function request<T>(
  endpoint: string,
  signal: AbortSignal,
  body?: { cdkey: string; session_info?: string },
): Promise<Envelope<T>> {
  const timeout = AbortSignal.timeout(body ? 25_000 : 12_000)
  let response: Response
  try {
    response = await fetch(`${baseUrl}/${endpoint}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([signal, timeout]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error(timeout.aborted ? '请求超时，请稍后再试。' : '暂时无法连接服务，请检查网络后重试。')
  }

  const result: unknown = await response.json().catch(() => null)
  if (
    typeof result !== 'object' || result === null ||
    !('success' in result) || typeof result.success !== 'boolean' ||
    !('msg' in result) || typeof result.msg !== 'string'
  ) {
    throw new Error(response.ok
      ? '服务返回了无法识别的数据，请稍后重试。'
      : `服务暂时不可用（HTTP ${response.status}）。`)
  }
  if (!response.ok && result.success) {
    throw new Error(`请求失败（HTTP ${response.status}）。`)
  }
  return result as Envelope<T>
}

export async function checkOrder(cdkey: string, signal: AbortSignal): Promise<Order> {
  const { success, msg, data } = await request<Order>('check', signal, { cdkey })
  if (!success) throw new Error(msg || '查卡失败，请稍后重试。')
  if (!data || typeof data.available !== 'boolean' ||
    (data.status !== null && typeof data.status !== 'number')) {
    throw new Error('服务返回的卡密状态不完整，请重新查询。')
  }
  return data
}

export async function getQueueCount(signal: AbortSignal): Promise<number> {
  const { success, msg, data } = await request<{ count: number }>('pending-queue-count', signal)
  if (!success) throw new Error(msg || '暂时无法获取队列人数。')
  if (!data || !Number.isInteger(data.count) || data.count < 0) {
    throw new Error('服务返回的队列人数无效。')
  }
  return data.count
}

export function changeOrder(
  operation: Operation,
  cdkey: string,
  sessionInfo: string,
  signal: AbortSignal,
) {
  const body = operation === 'cancel' ? { cdkey } : { cdkey, session_info: sessionInfo }
  return request<ActionData>(operation, signal, body)
}

export function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : '请求失败，请稍后重试。'
}
