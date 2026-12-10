import { CircleCheck, CircleHelp, Clock3, Info, ShieldCheck, Ticket } from 'lucide-react'
import type { Order, Verification } from './api'
import { formatTimestamp, isPending, orderLabel, rebindLabels, verificationLink } from './order'

interface Props {
  order: Order
  verification: Verification | null
  refreshRequired: boolean
}

export function OrderDetails({ order, verification, refreshRequired }: Props) {
  const isComplete = order.status === 1
  const pending = isPending(order)
  const needsVerification = order.status === -3 && order.app === 'claude'
  const createdAt = formatTimestamp(order.created_at)
  const updatedAt = formatTimestamp(order.updated_at || order.update_at)
  const kycStatus = verification?.kyc_status || order.kyc_status
  const kycLink = verificationLink(verification?.kyc_verification_url || order.kyc_verification_url)
  const rebindLabel = order.rebind_state && rebindLabels[order.rebind_state]
  const status = orderLabel(order)
  const hiddenLabel = order.status_label === status || (order.status === 0 && order.available) || order.status === -1 ||
    order.status === -2 || isComplete || order.status === null
  const Icon = isComplete ? CircleCheck : pending ? Clock3 : order.available ? Ticket : Info
  const tone = isComplete || order.available ? 'positive' : pending || needsVerification ? 'pending' : 'neutral'
  const details = [
    ['账号邮箱', order.account_email],
    ['账号 ID', order.user_id],
    ['上次异常账号', order.blocked_email],
    ['队列位置', order.queue_position && order.queue_position > 0
      ? `第 ${order.queue_position} 位` : null],
    ['提交时间（北京时间）', createdAt],
    ['更新时间（北京时间）', updatedAt],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))

  return (
    <section className="order-result" aria-labelledby="order-title">
      <div className="order-heading">
        <div>
          <h3 id="order-title">{order.gift_alias || '卡密状态'}</h3>
          {refreshRequired && <p>显示上次查询结果</p>}
          {!refreshRequired && pending && <p>每 10 秒更新进度</p>}
        </div>
        <span className={`order-badge ${tone}`} role="status">
          <Icon size={15} /> {status}
        </span>
      </div>
      {!hiddenLabel && order.status_label && <p className="status-description">{order.status_label}</p>}
      {details.length > 0 && (
        <dl className="order-details">
          {details.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
      {needsVerification && (
        <div className="verification">
          <ShieldCheck size={20} />
          <div>
            <h4>Claude 身份认证与重绑</h4>
            {rebindLabel && <p>{rebindLabel}</p>}
            {kycStatus && <p>认证状态 · {kycStatus}</p>}
            {!pending && (
              <>
                <p>{kycLink
                  ? '请先完成身份认证，再使用原账号的最新 SessionKey 申请重绑。'
                  : '可使用原账号的最新 SessionKey 查询认证状态并申请重绑。'}</p>
                {kycLink && <a href={kycLink} target="_blank" rel="noopener noreferrer">打开身份认证链接</a>}
              </>
            )}
          </div>
        </div>
      )}
      {order.status === null && <p className="status-description"><CircleHelp size={16} /> 请核对人工排单卡密后重新查询。</p>}
    </section>
  )
}
