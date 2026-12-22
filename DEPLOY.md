# 圣诞贺卡部署（Docker Compose）

服务器安装 Docker Engine 和 Docker Compose v2。把下面三个文件放在服务器同一目录，保留文件名，例如 `/opt/christmas/`：

- `docker-compose.yml`
- `nginx.conf`（挂载到 Nginx 的 `conf.d/default.conf`，不是主配置）
- `李诗妍-圣诞快乐.html`（已内嵌照片、字体、样式和脚本）

无需上传原视频、预览截图、`.git` 或本地预览脚本。请确保 Nginx 能读取两个挂载文件。

## 启动与验证

在服务器上执行：

```sh
cd /opt/christmas
docker compose config -q
docker compose up -d
docker compose exec -T christmas nginx -t
docker compose ps
curl -I http://127.0.0.1:9011/
```

预期返回 `HTTP/1.1 200 OK`。容器使用 `nginx:stable-alpine`，首次启动需要拉取镜像。宿主机 TCP 9011 映射至容器 80，服务会随 Docker 重启，除非手动停止。

手机浏览器打开 `http://服务器IP:9011/`。如果服务器本机可访问、手机无法访问，检查云安全组和防火墙是否允许手机所在网络访问 TCP 9011。

**隐私**：默认监听服务器所有接口，使用 HTTP，无登录验证。能访问端口的人都能看到内嵌照片。建议限制来源 IP 或使用私有网络；如通过同机反向代理提供 HTTPS，将映射改为 `127.0.0.1:9011:80` 并在代理端配置访问控制。手机新增照片仅存于该浏览器，不上传到服务器，也不会同步到其他设备。

## 更新与停止

更新时替换同名成品 HTML 或配置，再执行以下命令以重新挂载文件。只修改项目源码不会改变已部署的单文件。

```sh
docker compose up -d --force-recreate
docker compose logs --tail=50 christmas
```

停止并移除容器：`docker compose down`。本地文件不会被删除。
