---
id: enterprise-kyc
title: 企业实名认证
group: 企业认证
order: 20
routes:
  - /me/auth/type
  - /me/enterprise
  - /me/enterprise/base-info
  - /me/enterprise/face
  - /me/enterprise/bank
  - /me/enterprise/bank-verify
  - /me/kyc/status
  - /me/kyc/detail
  - /agreement/customer-enterprise
  - /agreement/aml-enterprise
  - /agreement/privacy-enterprise
prd: 企业客户 KYC 完整产品需求文档|./spec/prd/enterprise-kyc.html
---

## 1. 范围与入口
- 入口：我的 → 实名认证 → 选择「企业认证」→ 确认后进入 [企业认证](#/me/enterprise)。
- 一个账号只能在个人 / 企业认证中二选一；确认类型后立即锁定，认证页不再提供切换入口。
- 企业认证只要求登录，不依赖个人实名认证。
- 适用范围：珠宝、金银相关经营范围的企业或个体工商户。

## 2. 正向流程
```mermaid
flowchart TD
  A[选择企业认证] --> B[确认类型并锁定]
  B --> C[① 企业信息与证照]
  C --> D[② 法人人脸识别]
  D --> E[③ 对公账户]
  E --> F[④ 对公打款验证]
  F --> G[⑤ 认证成功]
  G --> H[去买金或返回我的]
```

## 3. 分支与异常流程
```mermaid
flowchart TD
  S[提交认证] --> A{资料是否齐全}
  A -- 否：停留并提示 --> S
  A -- 是 --> B{人工审核}
  B -- 通过 --> P[认证成功并锁定身份]
  B -- 驳回或高风险 --> R[驳回重提或转人工]
```

| 场景 / 触发 | 页面表现 | 处理 |
| --- | --- | --- |
| 未登录或登录失效：直接进入认证页 | 空态「请先登录」+ 去登录 | 登录后回跳认证页 |
| 已认证个人：尝试进入或提交企业认证 | 提示「当前账号已认证为个人用户，不能变更为企业认证」 | 不创建企业 KYC 单 |
| 营业执照识别失败：OCR 超时或无结果 | 图片保留，字段可手填 | 提示「识别失败，请手动填写」 |
| 信用代码已被占用：提交时服务端校验 | 提示「该企业已被其他账号认证」 | 终止提交，不可绕过 |
| 人脸核验失败：活体或比对不通过 | 停留人脸页，展示原因 | 可重试；连续失败转人工 |
| 打款金额不一致：输入金额与打款金额不符 | 提示「金额不一致，请核对银行流水」 | 可重试，剩余次数用尽后重新发起 |
| 打款超时或未到账：超过有效期仍未确认 | 展示打款状态与客服入口 | 不重复发起打款 |
| 重复提交：连续点击或网络重试 | 按钮 loading | 服务端按幂等键只生成一条认证单 |
| 审核驳回：服务端返回 rejected | 状态页展示驳回原因 + 去修改 | 修改后重新提交 |
| 网络超时：提交无响应 | 保留草稿 | 先查询状态，不重复提交 |

## 4. 服务端返回字段
### 4.1 营业执照 OCR
| 字段 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| ocrStatus | enum | 是 | `success` / `partial` / `failed` |
| companyName | string | 是 | 与营业执照一致，最长 100 字 |
| creditCode | string | 是 | 18 位统一社会信用代码 |
| companyType | string | 否 | 企业类型枚举，见 5.1 |
| capital | string | 否 | 注册资本原文，不做金额计算 |
| legalName | string | 是 | 法定代表人姓名 |
| legalIdNo | string | 是 | 18 位身份证号，默认脱敏 |
| legalPhone | string | 否 | 11 位手机号 |
| licenseImageKey | string | 是 | 营业执照对象存储 key |
| confidence | number | 否 | 0–1，低于阈值时提示人工核对 |

### 4.2 法人人脸核验
| 字段 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| verifyToken | string | 是 | 本次核验凭证，提交认证时回传 |
| passed | boolean | 是 | 活体 + 人脸比对是否通过 |
| similarity | number | 否 | 相似度 0–100 |
| livenessActions | string[] | 否 | 实际完成的动作：正对屏幕 / 张嘴 / 点头 |
| failReason | string | 否 | 失败原因码，用于文案映射 |
| faceImageKey | string | 否 | 核验留存照片 key，仅后台可查 |
| verifiedAt | string | 否 | 核验时间 |

### 4.3 对公账户与打款
| 字段 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| bankName | string | 是 | 开户行全称，含支行 |
| accountNoMasked | string | 是 | 只返回脱敏账号 |
| accountName | string | 是 | 开户名，需与企业名称一致 |
| accountMatched | boolean | 是 | 企业名称 / 账号 / 开户行 / 法人四要素核验结果 |
| verifyStatus | enum | 是 | `pending` / `waiting` / `verified` / `failed` / `expired` |
| payAmount | int | 否 | 打款金额，单位分，范围 1–100 |
| payAt | string | 否 | 打款时间 |
| expireAt | string | 否 | 核验有效期 |
| remainAttempts | int | 否 | 剩余可输入次数 |

### 4.4 认证提交与状态
| 字段 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| kycId | string | 是 | 认证单号，重复提交幂等键 |
| status | enum | 是 | 见 4.5 状态机 |
| remark | string | 否 | 驳回原因，直接展示给用户 |
| submittedAt | string | 否 | 提交时间 |
| verifiedAt | string | 否 | 通过时间 |
| customerType | enum | 是 | `individual` / `enterprise` |
| identityLocked | boolean | 是 | 身份是否已锁定 |

### 4.5 审核状态映射
| status | 页面文案 | 用户可做的操作 |
| --- | --- | --- |
| draft | 草稿 | 继续填写 |
| pending | 待审核 | 查看预计时效，0–3 个工作日 |
| reviewing | 审核中 | 不可修改资料 |
| passed | 已认证 | 查看认证详情、去买金 |
| rejected | 已驳回 | 查看原因并修改重提 |
| manual | 人工复核 | 查看预计时效、联系客服 |

## 5. 字段规则
1. 必填：企业名称、统一社会信用代码、法人姓名、法人身份证号、营业执照正面、法人身份证人像面 / 国徽面、手持身份证、开户行、对公账号、三份协议。
2. 选填：企业类型、注册资本、营业执照反面、法人手机号（OCR 可带出）。
3. 信用代码 18 位，提交前转大写；身份证号 18 位，末位 x 统一转大写 X。
4. 图片单张 ≤ 10MB，仅 jpg / png；上传成功后只保存对象 key。
5. 三份协议必须全部勾选：《企业客户身份识别协议》《反洗钱告知书》《信息使用授权书》；勾选结果上报协议版本与时间。

### 5.1 企业类型枚举
有限责任公司、股份有限公司、个体工商户、合伙企业、外商投资企业、国有企业、其他。

## 6. 关键逻辑
1. 草稿与断点续填：每步自动保存草稿；再次进入按「第一个未完成步骤」续填；审核中与已通过不允许修改资料。
2. 步骤顺序固定：企业信息 → 人脸 → 对公账户 → 打款验证 → 提交；前一步未完成不能进入下一步。
3. 人脸必须是法定代表人本人；企业认证不要求个人实名。
4. 打款验证：向对公账户打入 0.01–1 元，用户输入实收金额，金额一致即验证通过；超时或次数用尽需重新发起。
5. 打款验证通过后自动提交；服务端按 `kycId` 幂等，状态进入 pending，人工审核后流转到 passed / rejected。
6. 身份锁定：认证通过后 `customerType=enterprise` 且 `identityLocked=true`，不可改为个人；个人认证同理。
7. 驳回重提：保留已通过且在有效期内的人脸与打款结果，只重填被驳回项（该项规则待产品最终确认）。
8. 审核结果以服务端 status 为准，前端不根据本地步骤推断通过。

> 页面级细节（字段提示、全部状态、三份协议正文）见本页底部详细 PRD。
