---
id: market
title: 行情与资讯
group: 其他模块
order: 82
routes:
  - /market
  - /market/news
  - /market/news/:newsId
prd: 行情与资讯需求文档 v1.0|./spec/prd/market-news.html
---

## 范围
- 行情页、资讯列表、资讯详情、快捷交易入口。
- 本轮不重写精简版，完整流程、异常与字段规则见底部详细 PRD。

## 与本轮的关联
- 买金与回收的报价展示依赖行情数据；价格刷新与断线状态以服务端推送或轮询结果为准。
- 详细 PRD 已覆盖：刷新频率、断线阈值、到价提醒、资讯 mock 数据与合规声明。
