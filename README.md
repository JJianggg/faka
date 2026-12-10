# Claude 人工排单兑换中心

基于 React、Vite 和 TypeScript 的简体中文前端。浏览器通过 HTTPS 直连 RedeemGPT 的 Claude 人工排单 API。

## 运行

使用 Node.js 20.19+（20.x）或 22.12+。

```sh
npm ci
npm run dev
```

开发服务器默认地址为 http://localhost:5173。运行 `npm run build` 可以完成 TypeScript 检查并生成 `dist/`，将其部署到静态站点即可。运行 `npm run preview` 可以在本地预览构建产物。

## 排单流程

| 功能 | 请求 |
| --- | --- |
| 查卡和查询进度 | `POST /api/manual/check` |
| 提交排单 | `POST /api/manual/submit` |
| 取消排队 | `POST /api/manual/cancel` |
| 刷新全站队列数量 | `GET /api/manual/pending-queue-count` |
| 查询认证和申请重绑 | `POST /api/manual/rebind` |

页面在排队、处理中和重绑复核期间每 10 秒刷新订单。写入操作完成后会再次查卡，订单到账以查卡结果为准。卡密和 SessionKey 通过 JSON 请求体发送，页面将这些值保留在当前会话的内存中，SessionKey 在发起请求后会从输入框清空。

[RedeemGPT Claude 人工排单 API 文档](https://redeemgpt.com/developer_docs.html?api=redeem&lang=zh&section=manual)
