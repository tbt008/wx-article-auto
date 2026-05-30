---
name: wechat-fullstack-deploy
description: >
  公众号全栈项目部署 skill。用于将本地 wechat-publisher-backend 与 wechat-theme-editor
  构建后部署到服务器，支持前后端全量部署、仅前端部署、仅后端部署、服务验证和常见故障排查。
  触发词：重新部署、前后端部署、部署到服务器、重新部署前端、重新部署后端、发布线上。
author: codex
version: 1.0.0
---

# WeChat Fullstack Deploy

用于部署当前项目到线上服务器。

## 服务器连接

- 服务器 IP：`124.223.52.8`
- SSH 用户：`ubuntu`
- 推荐连接方式：SSH key
- 本机 SSH key：`~/.ssh/id_ed25519_github`
- SSH 命令：

```bash
ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8
```

安全约定：

- 不要把服务器密码明文写入 skill、脚本、仓库或日志。
- 如果 SSH key 失效，再向用户临时索取密码。
- 历史上用户提供过密码，但后续部署已改用 SSH key。

## 本地项目路径

工作区：

```bash
/Users/admin/Desktop/公众号全栈
```

后端：

```bash
/Users/admin/Desktop/公众号全栈/wechat-publisher-backend
```

前端：

```bash
/Users/admin/Desktop/公众号全栈/wechat-theme-editor
```

## 线上路径

后端 JAR：

```bash
/opt/wechat-fullstack/demo/target/wechat-publisher-backend-0.0.1-SNAPSHOT.jar
```

前端 Nginx 静态目录：

```bash
/opt/wechat-fullstack/公众号排版/dist
```

临时上传目录：

```bash
/tmp/wechat-publisher-backend-0.0.1-SNAPSHOT.jar
/tmp/wechat-frontend-dist/
```

## 线上服务

后端 systemd：

```bash
wechat-backend
```

后端本机端口：

```bash
127.0.0.1:8080
```

公网访问：

```bash
http://124.223.52.8:8001/
```

默认封面：

```bash
http://124.223.52.8:8001/assets/default-wechat-cover-wide.png
```

域名说明：

- `chstar.cc` 曾出现 DNSPod 拦截页。
- 稳定验证优先使用 `http://124.223.52.8:8001/`。

## 全量部署

从工作区执行。

```bash
cd /Users/admin/Desktop/公众号全栈/wechat-publisher-backend
./mvnw package -DskipTests

cd /Users/admin/Desktop/公众号全栈/wechat-theme-editor
npm run build
```

上传并替换线上产物：

```bash
rsync -az --delete -e "ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no" \
  /Users/admin/Desktop/公众号全栈/wechat-publisher-backend/target/wechat-publisher-backend-0.0.1-SNAPSHOT.jar \
  ubuntu@124.223.52.8:/tmp/wechat-publisher-backend-0.0.1-SNAPSHOT.jar

rsync -az --delete -e "ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no" \
  /Users/admin/Desktop/公众号全栈/wechat-theme-editor/dist/ \
  ubuntu@124.223.52.8:/tmp/wechat-frontend-dist/

ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8 '
set -e
cp /tmp/wechat-publisher-backend-0.0.1-SNAPSHOT.jar /opt/wechat-fullstack/demo/target/wechat-publisher-backend-0.0.1-SNAPSHOT.jar
rsync -a --delete /tmp/wechat-frontend-dist/ /opt/wechat-fullstack/公众号排版/dist/
sudo systemctl restart wechat-backend
sudo nginx -t
sudo systemctl reload nginx
sleep 7
systemctl is-active wechat-backend
systemctl is-active nginx
curl -sS --max-time 15 http://127.0.0.1:8080/api/dashboard
'
```

## 仅前端部署

```bash
cd /Users/admin/Desktop/公众号全栈/wechat-theme-editor
npm run build

rsync -az --delete -e "ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no" \
  /Users/admin/Desktop/公众号全栈/wechat-theme-editor/dist/ \
  ubuntu@124.223.52.8:/tmp/wechat-frontend-dist/

ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8 '
set -e
rsync -a --delete /tmp/wechat-frontend-dist/ /opt/wechat-fullstack/公众号排版/dist/
sudo nginx -t
sudo systemctl reload nginx
systemctl is-active nginx
'
```

## 仅后端部署

```bash
cd /Users/admin/Desktop/公众号全栈/wechat-publisher-backend
./mvnw package -DskipTests

rsync -az --delete -e "ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no" \
  /Users/admin/Desktop/公众号全栈/wechat-publisher-backend/target/wechat-publisher-backend-0.0.1-SNAPSHOT.jar \
  ubuntu@124.223.52.8:/tmp/wechat-publisher-backend-0.0.1-SNAPSHOT.jar

ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8 '
set -e
cp /tmp/wechat-publisher-backend-0.0.1-SNAPSHOT.jar /opt/wechat-fullstack/demo/target/wechat-publisher-backend-0.0.1-SNAPSHOT.jar
sudo systemctl restart wechat-backend
sleep 7
systemctl is-active wechat-backend
curl -sS --max-time 15 http://127.0.0.1:8080/api/dashboard
'
```

## 验证命令

验证公网首页是否加载最新构建包：

```bash
curl -sS -D - --max-time 15 http://124.223.52.8:8001/ -o /tmp/wechat-index.html
head -n 14 /tmp/wechat-index.html
```

验证 API：

```bash
curl -sS --max-time 15 http://124.223.52.8:8001/api/dashboard
```

验证 CORS：

```bash
curl -sS -D - --max-time 15 \
  -H 'Origin: http://chstar.cc' \
  http://124.223.52.8:8001/api/dashboard \
  -o /tmp/wechat-cors.json
cat /tmp/wechat-cors.json
```

验证公众号配置：

```bash
curl -sS --max-time 15 'http://124.223.52.8:8001/api/accounts?userId=2'
```

验证默认封面：

```bash
curl -sS -I --max-time 15 http://124.223.52.8:8001/assets/default-wechat-cover-wide.png
```

查看后端日志：

```bash
ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8 \
  'sudo journalctl -u wechat-backend -n 120 --no-pager'
```

## 数据库信息

线上 MySQL：

- 库名：`wx`
- 应用用户：`appuser`
- 密码不要写入 skill；如需直接查库，优先使用服务器已有 shell 历史或向用户临时索取。

常用只读检查：

```bash
ssh -i ~/.ssh/id_ed25519_github -o StrictHostKeyChecking=no ubuntu@124.223.52.8 \
  'mysql -uappuser -p wx -e "SELECT id,user_id,name,app_id,LENGTH(app_secret) AS secret_len,default_thumb_media_id FROM wechat_account;"'
```

## 已知线上事实

- `userId=2` 下的账号“我的公众号”曾验证过可真实创建微信草稿。
- 旧默认账号 `acc_default` 曾出现微信 `errcode=40125 invalid appsecret`。
- 默认封面 URL 是 `http://124.223.52.8:8001/assets/default-wechat-cover-wide.png`。
- 发布草稿失败时，优先区分：
  - 获取 access_token 失败：AppID/AppSecret 或公众号 IP 白名单问题。
  - 封面素材上传失败：封面图片、素材接口权限或 multipart 上传问题。
  - 草稿接口失败：公众号权限、内容格式、正文图片或微信接口限制。

## 执行原则

- 部署前先本地构建，构建失败就不要上传。
- 用户只说“重新部署”时，默认执行前后端全量部署。
- 用户说“重新部署前端/前端重新部署”时，只部署前端，不重启后端。
- 用户说“重新部署后端/后端重新部署”时，只部署后端。
- 部署后必须验证首页、API、CORS、服务状态。
- 不要回滚用户未要求回滚的代码或数据。
