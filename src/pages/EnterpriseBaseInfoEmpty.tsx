import { EnterpriseStepBaseInfoPage } from './EnterpriseStepBaseInfo'

/**
 * 企业资料待识别（独立全屏路由）：
 * 以空草稿渲染企业基本信息表单，用于评审上传营业执照前的 OCR 空态。
 */
export function EnterpriseBaseInfoEmptyPage() {
  return <EnterpriseStepBaseInfoPage forceEmpty />
}
