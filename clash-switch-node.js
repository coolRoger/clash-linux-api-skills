// clash-switch-node.js
const { parseArgs, clashRequest } = require("./clash-utils");

async function main() {
  const params = parseArgs();
  const controller = params.controller;
  const token = params.token;
  const node = params.node;
  const group = params.group || "🔰 节点选择"; // 默认组
  if (!controller || !token || !node) {
    console.error("错误: 必须提供 -controller, -token 和 -node 参数");
    process.exit(1);
  }

  try {
    // 可选：先检查节点是否在组的 all 列表中
    const data = await clashRequest("proxies", {}, controller, token);
    const proxies = data.proxies;
    const groupInfo = proxies[group];
    if (!groupInfo) {
      console.error(`组 ${group} 不存在`);
      process.exit(1);
    }
    if (!groupInfo.all || !groupInfo.all.includes(node)) {
      console.error(`节点 ${node} 不在组 ${group} 的可用列表中`);
      process.exit(1);
    }

    // 执行切换
    const result = await clashRequest(
      `proxies/${encodeURIComponent(group)}`,
      {
        method: "PUT",
        body: { name: node },
      },
      controller,
      token,
    );
    if (result.success) {
      console.log(
        JSON.stringify({ success: true, message: `已切换到 ${node}` }),
      );
    } else {
      console.error("切换失败");
      process.exit(1);
    }
  } catch (err) {
    console.error("切换节点失败:", err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
