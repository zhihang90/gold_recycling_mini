import { readMember } from './member'

/**
 * 支付密码（本地原型）：
 * - 按登录手机号隔离存储，切换账号互不影响
 * - 修改/忘记密码前必须通过人脸识别，验证结果只在本次会话内短时有效
 */
const PASSWORD_PREFIX = 'gold_recycling.pay_password.'
const FAIL_PREFIX = 'gold_recycling.pay_password_fail.'
const LOCK_PREFIX = 'gold_recycling.pay_password_lock.'
const FACE_KEY = 'gold_recycling.pay_password_face_at'
/** 人脸识别通过后 10 分钟内可进入设置页，防止绕过人脸直接改密 */
const FACE_TTL = 10 * 60 * 1000
/** 连续输错 3 次锁定 10 分钟 */
const PAY_PASSWORD_MAX_FAILS = 3
const PAY_PASSWORD_LOCK_MS = 10 * 60 * 1000

function safeRead(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeWrite(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* 隐私模式下忽略，不影响页面流程 */
  }
}

function accountKey() {
  const member = readMember()
  return `${PASSWORD_PREFIX}${member?.phone ?? 'guest'}`
}

function failKey() {
  const member = readMember()
  return `${FAIL_PREFIX}${member?.phone ?? 'guest'}`
}

function lockKey() {
  const member = readMember()
  return `${LOCK_PREFIX}${member?.phone ?? 'guest'}`
}

function readNumber(key: string) {
  const raw = safeRead(key)
  const value = Number(raw)
  return Number.isFinite(value) ? value : 0
}

/** 演示用固定支付密码：评审时可直接输入，避免忘记自己设置过的密码 */
const DEMO_PAY_PASSWORD = '123456'
/** 评审态用于演示「密码错误」的固定错误密码；其余 6 位均可通过 */
export const DEMO_WRONG_PAY_PASSWORD = '000000'

export function hasPayPassword() {
  return Boolean(safeRead(accountKey()))
}

/** 设置或重置密码时清零错误计数与锁定 */
export function savePayPassword(password: string) {
  safeWrite(accountKey(), password)
  clearPayPasswordFailures()
}

export function verifyPayPassword(password: string) {
  const saved = safeRead(accountKey())
  // 演示密码始终可用；已设置过密码时也接受真实密码
  const ok = password === DEMO_PAY_PASSWORD || (Boolean(saved) && saved === password)
  // 输对一次清零连续错误计数
  if (ok) clearPayPasswordFailures()
  return ok
}

/** 锁定剩余毫秒：0 表示未锁定或已到期 */
export function payPasswordLockRemainMs() {
  const until = readNumber(lockKey())
  if (!until) return 0
  const remain = until - Date.now()
  if (remain <= 0) {
    clearPayPasswordLock()
    return 0
  }
  return remain
}

/** 记录一次输错：达到 3 次写入锁定截止时间 */
export function recordPayPasswordFailure() {
  const fails = readNumber(failKey()) + 1
  if (fails >= PAY_PASSWORD_MAX_FAILS) {
    safeWrite(lockKey(), String(Date.now() + PAY_PASSWORD_LOCK_MS))
    safeWrite(failKey(), '0')
    return { locked: true, remainingAttempts: 0 }
  }
  safeWrite(failKey(), String(fails))
  return { locked: false, remainingAttempts: PAY_PASSWORD_MAX_FAILS - fails }
}

export function clearPayPasswordFailures() {
  try {
    window.localStorage.removeItem(failKey())
    window.localStorage.removeItem(lockKey())
  } catch {
    /* ignore */
  }
}

function clearPayPasswordLock() {
  try {
    window.localStorage.removeItem(lockKey())
  } catch {
    /* ignore */
  }
}

/** 人脸识别成功后打标记，设置完成后清除（10 分钟内有效）；人脸核验同时解除密码锁定 */
export function markPayPasswordFaceVerified() {
  safeWrite(FACE_KEY, String(Date.now()))
  clearPayPasswordFailures()
}

export function isPayPasswordFaceVerified() {
  const raw = safeRead(FACE_KEY)
  if (!raw) return false
  const at = Number(raw)
  return Number.isFinite(at) && Date.now() - at < FACE_TTL
}

export function clearPayPasswordFaceVerified() {
  try {
    window.localStorage.removeItem(FACE_KEY)
  } catch {
    /* ignore */
  }
}
