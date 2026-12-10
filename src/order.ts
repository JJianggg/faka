import type { Order } from './api'

const labels = new Map<number | null, string>([
  [0, '卡密可用'],
  [-1, '排队中'],
  [-2, '处理中'],
  [-3, '待认证或重绑复核'],
  [1, '订阅已到账'],
  [-999, '订单异常'],
  [-1000, '卡密已作废'],
  [null, '卡密不存在'],
])

export const rebindLabels: Record<string, string> = {
  available: '可申请重绑',
  binding: '正在绑定',
  verifying: '正在复核订阅权益',
  failed: '上次重绑未完成',
}

export function orderLabel(order: Order) {
  if (order.status === 0 && !order.available) return '卡密暂不可用'
  return labels.get(order.status) ?? order.status_label ?? '未知状态'
}

export function isPending(order: Order) {
  return order.status === -1 || order.status === -2 ||
    (order.status === -3 && (order.rebind_state === 'binding' || order.rebind_state === 'verifying'))
}

export function canRebind(order: Order) {
  return order.app === 'claude' && order.status === -3 && Boolean(order.rebind_state) && !isPending(order)
}

export function canSubmit(order: Order) {
  return order.available && order.status !== -1000
}

export function submissionVerificationMessage(code?: string, status?: string) {
  switch (code) {
    case 'account.kyc_pending':
      return 'Claude 账号需要完成身份认证。请登录 Claude 完成认证后再提交。'
    case 'account.kyc_under_review':
      return 'Claude 账号的身份认证正在审核，请等待审核通过后再提交。'
    case 'account.kyc_denied':
      return 'Claude 账号的身份认证未通过，当前无法提交排单。'
    case 'provider.temporary_error':
      if (status === 'unavailable') {
        return '兑换服务暂时无法核实 Claude 账号的身份认证状态，请稍后重试。'
      }
  }
}

export function parseTimestamp(value?: string | null) {
  if (!value) return null
  const timestamp = value.trim().replace(' ', 'T')
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
  const milliseconds = Date.parse(hasTimezone ? timestamp : `${timestamp}+08:00`)
  return Number.isFinite(milliseconds) ? milliseconds : null
}

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function formatTimestamp(value?: string | null) {
  const timestamp = parseTimestamp(value)
  return timestamp === null ? null : dateFormatter.format(timestamp)
}

export function cancelAt(order: Order) {
  const createdAt = parseTimestamp(order.created_at)
  return createdAt === null ? null : createdAt + 40 * 60_000
}

export function verificationLink(value?: string) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export function readSessionKey(value: string) {
  // Accept the documented Cookie fragment while sending only the sessionKey value.
  const key = value.trim().match(/^(?:sessionKey=)?(sk-ant-sid[^\s;]+)(?=\s*;|$)/)
  return key?.[1] ?? null
}
