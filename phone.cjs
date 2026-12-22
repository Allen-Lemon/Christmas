// Run on a trusted home network. Serve the self-contained greeting only, never the project directory.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const { randomBytes } = require('node:crypto');
const { execFile } = require('node:child_process');
const localTest = process.argv.includes('--local-test');
const card = fs.readFileSync(path.join(__dirname, '李诗妍-圣诞快乐.html'));
const route = '/' + randomBytes(16).toString('hex');
const adapters = Object.entries(os.networkInterfaces())
  .filter(([name]) => !/zerotier|virtual|vmware|loopback|tun|vpn|tailscale|vEthernet/i.test(name))
  .flatMap(([name, addresses]) => addresses.filter(a => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)).map(a => ({ name, ip: a.address })));
const adapter = adapters.find(a => /Wi-Fi|WLAN|无线/i.test(a.name)) || adapters[0];
if (!localTest && !adapter) {
  console.error('找不到可用的局域网地址。请先将电脑和手机连接至同一家庭网络。');
  process.exit(1);
}
const host = localTest ? '127.0.0.1' : adapter.ip;
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' || req.url !== route || req.headers.host !== `${host}:${server.address().port}`) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(card);
});
server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? '预览端口已占用，请先关闭上次的预览窗口。' : err.message);
  process.exitCode = 1;
});
server.listen(localTest ? 0 : 12250, host, () => {
  const url = `http://${host}:${server.address().port}${route}`;
  console.log(url);
  if (localTest) return;
  console.log(`\n${adapter.name} · 手机与电脑使用同一可信网络，用相机扫码后选择浏览器打开。`);
  console.log('仅在此窗口开启期间可访问。关闭窗口或按 Ctrl+C 停止预览。不要转发给陌生人。');
  // npm for Windows includes this library. The address still works without it.
  try {
    const QR = require(path.join(path.dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'));
    const qr = new QR(-1, 0);
    qr.addData(url); qr.make();
    const size = qr.getModuleCount() + 8;
    const cells = qr.modules.map((row,y) => row.map((on,x) => on ? `M${x+4} ${y+4}h1v1h-1z` : '').join('')).join('');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-'));
    const file = path.join(folder, 'phone.html');
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><title>手机预览</title><body style="text-align:center;font:18px system-ui;background:#080d27;color:white;padding:5vh 0"><h1>手机扫码，打开圣诞树</h1><p>手机与电脑连接同一可信网络，请保持命令窗口开启</p><svg width="380" viewBox="0 0 ${size} ${size}" style="background:white" shape-rendering="crispEdges"><path d="${cells}"/></svg><p>${url}</p><p>预览结束后，关闭命令窗口即可停止访问。</p>`);
    execFile('explorer.exe', [file], () => {});
    process.on('exit', () => { fs.rmSync(file, { force: true }); fs.rmdirSync(folder); });
  } catch {
    console.log('没有找到本机二维码工具，请将上方网址输入手机浏览器。');
  }
});
process.on('SIGINT', () => process.exit(0));
