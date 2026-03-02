// clash-utils.js
/**
 * 解析命令行参数，支持 -key=value 或 -flag 格式
 * 自动去除值的引号
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const params = {};
  for (const arg of args) {
    if (arg.startsWith("-")) {
      const eqIndex = arg.indexOf("=");
      if (eqIndex > -1) {
        let key = arg.substring(1, eqIndex);
        let value = arg.substring(eqIndex + 1);
        // 去除包裹的引号
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.substring(1, value.length - 1);
        } else if (value.startsWith("'") && value.endsWith("'")) {
          value = value.substring(1, value.length - 1);
        }
        params[key] = value;
      } else {
        params[arg.substring(1)] = true;
      }
    }
  }
  return params;
}

/**
 * 向 Clash API 发送请求（使用原生 fetch）
 * @param {string} endpoint API 路径，如 'proxies'
 * @param {object} options 包含 method, body 等
 * @param {string} controller Clash API 基础地址（如 http://127.0.0.1:9090）
 * @param {string} token API 密钥
 */
async function clashRequest(endpoint, options = {}, controller, token) {
  // 如果没有协议前缀，自动添加 http://
  let baseUrl = controller;
  if (!/^https?:\/\//i.test(baseUrl)) {
    baseUrl = "http://" + baseUrl;
  }
  const url = `${baseUrl}/${endpoint.replace(/^\//, "")}`;
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const fetchOptions = {
    method: options.method || "GET",
    headers,
  };
  if (options.body) {
    fetchOptions.body = JSON.stringify(options.body);
  }
  const response = await fetch(url, fetchOptions);
  if (response.status === 204) {
    return { success: true };
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }
  return await response.json();
}

module.exports = { parseArgs, clashRequest };
