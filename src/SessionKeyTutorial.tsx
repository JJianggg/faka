import { useEffect, useId, useRef, useState } from 'react'
import { Info, X } from 'lucide-react'
import guideImage from './assets/claude-sk-guide.png'

const claudeUrl = 'https://claude.ai/'

interface Props {
  open: boolean
  onClose: () => void
}

export function SessionKeyTutorial({ open, onClose }: Props) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const imageCloseRef = useRef<HTMLButtonElement>(null)
  const [imageOpen, setImageOpen] = useState(false)

  useEffect(() => {
    if (!open) setImageOpen(false)
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (imageOpen) setImageOpen(false)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose, imageOpen])

  useEffect(() => {
    if (imageOpen) imageCloseRef.current?.focus()
  }, [imageOpen])

  if (!open) return null

  return (
    <div className="sk-tutorial-overlay" onClick={onClose}>
      <div
        className="sk-tutorial"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="sk-tutorial-header">
          <h2 id={titleId}>获取 SessionKey 教程</h2>
          <button
            ref={closeRef}
            className="sk-tutorial-close"
            type="button"
            aria-label="关闭教程"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>

        <p className="sk-tutorial-lead">按以下 4 步，从浏览器复制 Claude 的 sessionKey。</p>

        <ol className="sk-tutorial-steps">
          <li>
            <span className="sk-step-num">01</span>
            <div>
              <h3>打开并登录 Claude</h3>
              <p>打开 claude.ai，登录需要充值的账号。</p>
              <a className="sk-open-claude" href={claudeUrl} target="_blank" rel="noopener noreferrer">
                打开 Claude →
              </a>
            </div>
          </li>
          <li>
            <span className="sk-step-num">02</span>
            <div>
              <h3>打开开发者工具</h3>
              <p>按 F12，切到顶部「Application / 应用」面板。</p>
            </div>
          </li>
          <li>
            <span className="sk-step-num">03</span>
            <div>
              <h3>进入 Cookies</h3>
              <p>左侧 Storage → Cookies → 点 https://claude.ai。</p>
            </div>
          </li>
          <li>
            <span className="sk-step-num">04</span>
            <div>
              <h3>复制 sessionKey</h3>
              <p>在列表里找到 sessionKey，复制完整 Value（sk-ant-sid... 开头）粘贴到输入框。</p>
            </div>
          </li>
        </ol>

        <button
          className="sk-steps-link"
          type="button"
          onClick={() => setImageOpen(true)}
        >
          点击查看获取 sessionKey 具体步骤图
        </button>
        <button
          className="sk-preview"
          type="button"
          onClick={() => setImageOpen(true)}
          aria-label="查看获取 sessionKey 具体步骤大图"
        >
          <img
            src={guideImage}
            alt="获取 sessionKey 具体步骤图：在开发者工具的 Cookies 列表中找到 sessionKey"
          />
        </button>

        <p className="sk-tutorial-note">
          <Info size={18} />
          <span>系统会自动截取并提交 sk-ant-sid 开始的 Session 值。</span>
        </p>

        <footer className="sk-tutorial-footer">
          <button className="sk-btn-cancel" type="button" onClick={onClose}>取消</button>
          <a className="sk-btn-jump" href={claudeUrl} target="_blank" rel="noopener noreferrer">跳转</a>
        </footer>
      </div>
      {imageOpen && (
        <div
          className="sk-image-overlay"
          onClick={(event) => {
            event.stopPropagation()
            setImageOpen(false)
          }}
        >
          <div
            className="sk-image-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="获取 sessionKey 具体步骤图"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={imageCloseRef}
              className="sk-image-close"
              type="button"
              aria-label="关闭步骤图"
              onClick={() => setImageOpen(false)}
            >
              <X size={20} />
            </button>
            <img
              className="sk-steps-image"
              src={guideImage}
              alt="获取 sessionKey 具体步骤图：在开发者工具的 Cookies 列表中找到 sessionKey"
            />
          </div>
        </div>
      )}
    </div>
  )
}
