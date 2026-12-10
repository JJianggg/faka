import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CircleAlert, CircleCheck, Clock3, Eye, EyeOff, KeyRound,
  LoaderCircle, LockKeyhole, Search, ShieldCheck, Ticket,
} from 'lucide-react'
import { cancelAt, canRebind, canSubmit, readSessionKey } from './order'
import { OrderDetails } from './OrderDetails'
import { QueueSummary } from './QueueSummary'
import { useManualOrder } from './useManualOrder'
import { SessionKeyTutorial } from './SessionKeyTutorial'

function useCountdown(deadline: number) {
  const [, setNow] = useState(0)
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  const active = seconds > 0
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [active])
  return seconds
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes} 分 ${seconds % 60} 秒` : `${seconds} 秒`
}

function Guide({ onOpenTutorial }: { onOpenTutorial: () => void }) {
  return (
    <aside className="sidebar" aria-label="排单帮助">
      <section className="guide">
        <h2>排单指南</h2>
        <ol className="guide-list">
          <li>
            <span className="guide-icon"><Ticket size={18} /></span>
            <div><h3>查询卡密</h3><p>用 CDK 查看商品和订单状态。</p></div>
          </li>
          <li>
            <span className="guide-icon"><KeyRound size={18} /></span>
            <div>
              <h3>提交排单</h3>
              <p>卡密可用时，提交 SessionKey。</p>
              <button className="session-guide-link guide-tutorial-link" type="button" onClick={onOpenTutorial}>
                获取 SessionKey 教程
              </button>
            </div>
          </li>
          <li>
            <span className="guide-icon"><Clock3 size={18} /></span>
            <div><h3>查看进度</h3><p>用同一卡密查看排队和到账。</p></div>
          </li>
        </ol>
      </section>
      <section className="precheck-card">
        <span className="guide-icon"><ShieldCheck size={20} /></span>
        <div>
          <h2>账号身份认证</h2>
          <p>如果 Claude 提示需要身份认证，请登录 Claude 完成认证后再提交。</p>
        </div>
      </section>
    </aside>
  )
}

export default function App() {
  const [cdkey, setCdkey] = useState('')
  const [sessionInfo, setSessionInfo] = useState('')
  const [showSession, setShowSession] = useState(false)
  const [confirmedAction, setConfirmedAction] = useState<'submit' | 'rebind' | null>(null)
  const [keyError, setKeyError] = useState('')
  const [sessionError, setSessionError] = useState('')
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const {
    order, activity, notice, verification, refreshRequired,
    refreshError, cooldownUntil, reset, run,
  } = useManualOrder()

  const busy = Boolean(activity)
  const cancelRemaining = useCountdown(order?.status === -1 ? cancelAt(order) ?? 0 : 0)
  const rebindRemaining = useCountdown(cooldownUntil)
  const credentialAction = order && (canRebind(order) ? 'rebind' : canSubmit(order) ? 'submit' : null)
  const canSendSession = Boolean(credentialAction && credentialAction === confirmedAction &&
    !busy && !refreshRequired && (credentialAction !== 'rebind' || rebindRemaining === 0))

  function clearSession() {
    setSessionInfo('')
    setShowSession(false)
    setSessionError('')
    setConfirmedAction(null)
  }

  function query(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const key = cdkey.trim()
    if (!key) {
      setKeyError('请输入人工排单卡密。')
      return
    }
    clearSession()
    void run('check', key)
  }

  function sendSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!credentialAction || !canSendSession) return
    const sessionKey = readSessionKey(sessionInfo)
    if (!sessionKey) {
      setSessionError('请输入以 sk-ant-sid 开头的 SessionKey，或对应的 sessionKey Cookie 片段。')
      return
    }
    clearSession()
    void run(credentialAction, cdkey.trim(), sessionKey)
  }

  function cancel() {
    if (busy || refreshRequired || order?.status !== -1 || cancelRemaining) return
    if (window.confirm('确认取消当前排单？取消后可以重新查询卡密。')) {
      clearSession()
      void run('cancel', cdkey.trim())
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="layout header-content">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><Ticket size={20} /></span>
            <span className="brand-context">兑换中心</span>
          </div>
        </div>
      </header>

      <main className="layout page-content">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <h1 id="page-title"><span>Claude</span> 人工排单</h1>
            <p>提交 Claude 订阅充值，随时查看排单进度与到账状态。</p>
          </div>
          <QueueSummary />
        </section>

        <div className="workspace">
          <section className="lookup" aria-labelledby="lookup-title">
            <h2 id="lookup-title">卡密查询</h2>
            <form onSubmit={query} noValidate>
              <label htmlFor="cdkey">人工排单卡密</label>
              <div className="query-fields">
                <div className="key-field">
                  <Ticket size={19} aria-hidden="true" />
                  <input
                    id="cdkey"
                    className="key-input"
                    value={cdkey}
                    onChange={(event) => {
                      setCdkey(event.target.value)
                      setKeyError('')
                      clearSession()
                      reset()
                    }}
                    placeholder="请输入人工派单CDK"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    aria-invalid={Boolean(keyError)}
                    aria-describedby={keyError ? 'cdkey-error' : undefined}
                    disabled={busy}
                  />
                </div>
                <button className="button primary" type="submit" disabled={busy}>
                  {activity === 'check' ? <LoaderCircle size={17} className="spinning" /> : <Search size={17} />}
                  {activity === 'check' ? '查询中…' : '查询卡密'}
                </button>
              </div>
              {keyError && <p className="field-error" id="cdkey-error" role="alert">{keyError}</p>}
            </form>

            {notice && (
              <div className={`feedback ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
                {notice.tone === 'error' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
                <span>{notice.message}</span>
              </div>
            )}
            {refreshError && (
              <div className="feedback error" role="status"><CircleAlert size={18} />
                <span>进度刷新失败。{refreshError}</span>
              </div>
            )}
            {order && <OrderDetails order={order} verification={verification} refreshRequired={refreshRequired} />}
            {credentialAction && (
              <form className="session-form" onSubmit={sendSession} noValidate>
                <div className="session-label-row">
                  <label htmlFor="session-key">
                    {credentialAction === 'rebind' ? '原 Claude 账号的 SessionKey' : 'Claude SessionKey'}
                  </label>
                  <button className="session-guide-link" type="button" onClick={() => setTutorialOpen(true)}>
                    获取 SessionKey 教程
                  </button>
                </div>
                <div className="session-field">
                  <input
                    key={credentialAction}
                    id="session-key"
                    type={showSession ? 'text' : 'password'}
                    value={sessionInfo}
                    onChange={(event) => {
                      setSessionInfo(event.target.value)
                      setSessionError('')
                    }}
                    placeholder="sk-ant-sid…"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    aria-invalid={Boolean(sessionError)}
                    aria-describedby={sessionError ? 'session-error' : undefined}
                    disabled={busy || refreshRequired}
                  />
                  <button
                    className="visibility-button"
                    type="button"
                    aria-label={showSession ? '隐藏 SessionKey' : '显示 SessionKey'}
                    onClick={() => setShowSession((shown) => !shown)}
                  >
                    {showSession ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {sessionError && <p className="field-error" id="session-error" role="alert">{sessionError}</p>}
                <label className="session-consent">
                  <input
                    type="checkbox"
                    checked={credentialAction === confirmedAction}
                    onChange={(event) => setConfirmedAction(event.target.checked ? credentialAction : null)}
                    disabled={busy || refreshRequired}
                    required
                  />
                  <span>
                    我同意提交 Claude SessionKey，用于{credentialAction === 'rebind' ? '核验账号并申请重绑' : '核验账号并提交排单'}。
                  </span>
                </label>
                <button
                  type="submit"
                  className="button primary"
                  disabled={!canSendSession}
                >
                  {activity === credentialAction && <LoaderCircle size={17} className="spinning" />}
                  {activity === credentialAction ? '正在处理…' : credentialAction === 'submit' ? '提交人工排单'
                    : rebindRemaining > 0 ? `${rebindRemaining} 秒后可重试` : '查询认证并申请重绑'}
                </button>
              </form>
            )}
            {order?.status === -1 && (
              <div className="cancel-area">
                <p>{cancelRemaining > 0
                  ? `排单满 40 分钟可申请取消，还需等待 ${formatDuration(cancelRemaining)}。`
                  : '排单满 40 分钟且仍待接单时，可申请取消。'}</p>
                <button
                  className="button secondary"
                  type="button"
                  onClick={cancel}
                  disabled={busy || refreshRequired || cancelRemaining > 0}
                >
                  {activity === 'cancel' && <LoaderCircle size={17} className="spinning" />}
                  {activity === 'cancel' ? '取消中…' : '取消排队'}
                </button>
              </div>
            )}
            {!order && (
              <div className="lookup-instruction">
                <LockKeyhole size={16} />
                <span>请保管好卡密，刷新后需重新输入。</span>
              </div>
            )}
          </section>
          <Guide onOpenTutorial={() => setTutorialOpen(true)} />
        </div>
      </main>
      <SessionKeyTutorial open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </>
  )
}
