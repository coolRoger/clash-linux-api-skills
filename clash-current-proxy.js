// clash-current-proxy.js
const { parseArgs, clashRequest } = require("./clash-utils");

/**
 * 递归解析最终节点
 * @param {object} proxies 所有代理信息
 * @param {string} name 当前节点/组名
 * @param {Set} visited 循环检测
 */
async function resolveFinal(proxies, name, visited = new Set()) {
  if (visited.has(name)) return `${name} (循环)`;
  visited.add(name);
  const proxy = proxies[name];
  if (!proxy) return `${name} (不存在)`;
  const nodeTypes = [
    "Direct",
    "Reject",
    "Shadowsocks",
    "Vmess",
    "AnyTLS",
    "Compatible",
    "Pass",
    "RejectDrop",
    "Trojan",
    "Socks5",
  ];
  if (nodeTypes.includes(proxy.type)) return name;
  if (!proxy.now) return `${name} (无选中)`;
  return resolveFinal(proxies, proxy.now, visited);
}

async function main() {
  const params = parseArgs();
  const controller = params.controller;
  const token = params.token;
  const group = params.group || "🔰 节点选择"; // 默认组名
  if (!controller || !token) {
    console.error("错误: 必须提供 -controller 和 -token 参数");
    process.exit(1);
  }

  try {
    const data = await clashRequest("proxies", {}, controller, token);
    const proxies = data.proxies;
    const proxy = proxies[group];
    if (!proxy) {
      console.error(`组 ${group} 不存在`);
      process.exit(1);
    }
    const now = proxy.now;
    if (!now) {
      console.error(`组 ${group} 没有当前选中节点`);
      process.exit(1);
    }
    // 判断 now 是否是具体节点
    const nowProxy = proxies[now];
    if (
      nowProxy &&
      ["Selector", "URLTest", "Relay", "LoadBalance"].includes(nowProxy.type)
    ) {
      const final = await resolveFinal(proxies, now);
      console.log(JSON.stringify({ group, current: now, final }, null, 2));
    } else {
      console.log(JSON.stringify({ group, current: now }, null, 2));
    }
  } catch (err) {
    console.error("查询当前节点失败:", err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
