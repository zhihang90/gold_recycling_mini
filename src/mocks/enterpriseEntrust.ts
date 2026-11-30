/**
 * 企业购金委托书上传件：模块级内存存储。
 * 去协议阅读页再返回时组件会重新挂载，用这里保住已上传的扫描件；
 * 刷新页面或关闭标签页后清空，符合本地原型的临时凭证定位。
 */
interface EnterpriseEntrustFiles {
  /** 《授权代表交易委托书》扫描件 */
  trading: string[]
  /** 《授权代表签署文件委托书》扫描件 */
  signing: string[]
}

const EMPTY: EnterpriseEntrustFiles = { trading: [], signing: [] }

let files: EnterpriseEntrustFiles = { ...EMPTY }

export function readEnterpriseEntrustFiles(): EnterpriseEntrustFiles {
  return { trading: [...files.trading], signing: [...files.signing] }
}

export function writeEnterpriseEntrustFiles(next: EnterpriseEntrustFiles) {
  files = { trading: [...next.trading], signing: [...next.signing] }
}

/** 支付成功后清空，避免下一笔订单沿用上一笔的委托书 */
export function clearEnterpriseEntrustFiles() {
  files = { ...EMPTY }
}
