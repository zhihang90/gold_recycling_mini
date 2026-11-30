---
id: wallet
title: 钱包充值与提现
group: 其他模块
order: 80
routes:
  - /me/wallet
  - /me/recharge
  - /me/recharge/detail
  - /me/withdraw
  - /me/withdraw/detail
prd: 钱包充值与提现产品设计方案|./spec/prd/wallet-recharge-withdraw.html
---

## 范围
- 钱包首页、充值、提现、银行卡管理、充值 / 提现流水详情。
- 本轮不重写精简版，完整流程、异常与字段规则见底部详细 PRD。

## 与本轮的关联
- 企业买金依赖钱包余额支付；支付结果与余额变动以服务端为准。
- 详细 PRD 已覆盖：D+1 可提、T+0 到账、退票冻结、通道维护、重复提交与对账兜底。
