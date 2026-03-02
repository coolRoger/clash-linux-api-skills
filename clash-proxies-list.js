// clash-proxies-list.js
const { parseArgs, clashRequest } = require("./clash-utils");

async function main() {
  const params = parseArgs();
  const controller = params.controller;
  const token = params.token;
  if (!controller || !token) {
    console.error("错误: 必须提供 -controller 和 -token 参数");
    process.exit(1);
  }

  try {
    const data = await clashRequest("proxies", {}, controller, token);
    const proxies = data.proxies;
    const groups = [];
    for (const [name, info] of Object.entries(proxies)) {
      if (["Selector", "URLTest", "Relay", "LoadBalance"].includes(info.type)) {
        groups.push({
          name,
          type: info.type,
          now: info.now || "",
          nodeCount: info.all ? info.all.length : 0,
        });
      }
    }
    console.log(JSON.stringify(groups, null, 2));
  } catch (err) {
    console.error("获取策略组列表失败:", err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
