---
name: "clash-linux-api"
description: "管理 Clash 控制器：列出策略组、查询当前节点、切换节点。用户提出代理/Clash 节点查询或切换需求时调用。"
---

# Clash Linux API 技能

本技能封装了对 Clash 控制器的常用操作：获取策略组列表、查询某策略组当前/最终节点、以及将策略组切换到指定节点。适用于需要在终端或自动化流程中以结构化方式操控 Clash 的场景。

## 何时调用
- 用户提到“Clash/代理/节点/策略组/切换/当前节点/列表”
- 用户希望切换到某个节点或查看当前节点
- 用户让你用 API/脚本控制 Clash 控制器

## 能力清单
- 列出策略组（名称、类型、当前选择、可选节点数量）
- 查询策略组当前节点；如为嵌套选择器，解析最终落点节点
- 将指定策略组切换到某个存在于其候选列表中的节点

## 环境与前提
- Node.js 18+（内置 fetch）
- 已启用 Clash 外部控制接口（如 127.0.0.1:9090）并获得 API 密钥
- 需提供：
  - controller：Clash 控制器地址（可省略协议，默认补全为 http://）
  - token：API Token
  - group：策略组名称（可选，默认“🔰 节点选择”）
  - node：切换场景所需的目标节点名

## 若未配置 controller/secret（快速指南）
- 目标：开启外部控制端口并提供可视化面板（Dashboard），以便获取 controller 与 secret
- 步骤：
  1) 下载 Dashboard 静态文件（任选其一，如 yacd 或官方 clash-dashboard）
  
  ```bash
  # 示例：下载 yacd 最新构建
  mkdir -p /opt/clash-dashboard
  cd /opt/clash-dashboard
  # 可前往 yacd 或 clash-dashboard 的发布页下载 zip 并解压到该目录
  # 例如：wget .../yacd.zip && unzip yacd.zip -d /opt/clash-dashboard
  ```
  
  2) 编辑 Clash 运行目录下的 config.yaml（常见路径：~/.config/clash/config.yaml），新增以下字段：
  
  ```yaml
  external-controller: 127.0.0.1:9090
  external-ui: /opt/clash-dashboard
  secret: "YOUR_TOKEN"
  ```
  
  - external-controller：对外控制端口与地址，建议绑定 127.0.0.1 避免暴露
  - external-ui：Dashboard 静态资源所在目录
  - secret：API 密钥；脚本中的 -token 参数即为此值
  
  3) 重启 Clash 使配置生效（依据你的安装方式重启进程或服务）
  
  4) 验证：
  
  ```bash
  # 版本接口（无鉴权）
  curl http://127.0.0.1:9090/version
  
  # 带鉴权访问（推荐）
  curl -H "Authorization: Bearer YOUR_TOKEN" http://127.0.0.1:9090/proxies
  ```
  
  - 浏览器访问 http://127.0.0.1:9090/ui 打开 Dashboard
  - 若端口未通或返回 401，请检查 secret 与绑定地址是否正确

## 脚本入口
- 列表：[clash-proxies-list.js](./clash-proxies-list.js)
- 当前节点解析：[clash-current-proxy.js](./clash-current-proxy.js)
- 切换节点：[clash-switch-node.js](./clash-switch-node.js)
- 工具函数：[clash-utils.js](./clash-utils.js)

## 使用方法
1) 列出策略组

```bash
node clash-proxies-list.js -controller=127.0.0.1:9090 -token=YOUR_TOKEN
```

示例输出：

```json
[
  { "name": "🔰 节点选择", "type": "Selector", "now": "自动选择", "nodeCount": 12 },
  { "name": "NETFLIX", "type": "Selector", "now": "香港01", "nodeCount": 8 }
]
```

2) 查询当前/最终节点（支持递归到最终落点）

```bash
node clash-current-proxy.js -controller=127.0.0.1:9090 -token=YOUR_TOKEN -group="🔰 节点选择"
```

可能输出：

```json
{ "group": "🔰 节点选择", "current": "自动选择", "final": "香港01" }
```

或：

```json
{ "group": "🔰 节点选择", "current": "香港01" }
```

3) 切换到指定节点

```bash
node clash-switch-node.js -controller=127.0.0.1:9090 -token=YOUR_TOKEN -group="🔰 节点选择" -node="香港01"
```

示例输出：

```json
{ "success": true, "message": "已切换到 香港01" }
```

## 决策流程（面向智能体）
- 若用户意图为“查看列表”，执行 列表 脚本并返回 JSON 列表
- 若意图为“看当前节点”，执行 当前节点脚本；如存在嵌套选择器，返回包含 final 字段
- 若意图为“切换节点”，先用 列表 校验目标节点是否在组的 all 内，再执行 切换脚本
- 缺少必填参数（controller/token/node）即提示缺失项；group 缺省则使用“🔰 节点选择”
- 不回显敏感信息（token）；controller 若无协议前缀自动补全 http://

## 错误处理与提示
- 控制器/密钥错误、组不存在、节点不在候选列表等场景下，脚本会输出中文错误并非零退出
- 面向用户的回复需包含简短原因说明，并附上脚本返回的关键字段以便排查

## 回复风格（面向用户）
- 使用中文简洁说明 + 结构化结果（JSON 代码块）
- 直接给出结论（如“已切换到 …”“当前最终节点为 …”）并提供必要上下文

## 示例对话
- 用户：列一下 Clash 的策略组
  - 智能体：运行列表脚本并返回 JSON 列表
- 用户：现在用的是什么节点？
  - 智能体：运行当前节点脚本，并说明 current 与（如有）final
- 用户：把“🔰 节点选择”切到“香港01”
  - 智能体：校验后执行切换脚本，返回成功信息
