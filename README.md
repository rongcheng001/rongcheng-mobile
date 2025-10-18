# 仁成-移动

手机端Web应用，供超级管理员管理用户和查看门店数据。

## 功能特性

- 🔐 **安全登录** - 与电脑端相同的加密方式
- 👥 **用户管理** - 创建、查看、管理用户
- 🏪 **门店数据** - 查看所有门店信息
- 📊 **数据概览** - 统计数据和图表展示
- 🔄 **最近动态** - 实时活动记录
- 📱 **响应式设计** - 完美适配手机端

## 部署说明

### GitHub 部署

1. 创建新的GitHub仓库
2. 将所有文件上传到仓库
3. 在Netlify中连接GitHub仓库

### Netlify 部署

1. 登录 [Netlify](https://netlify.com)
2. 选择 "New site from Git"
3. 连接你的GitHub仓库
4. 构建设置：
   - Build command: (留空，因为是静态文件)
   - Publish directory: `.` (根目录)
5. 点击 "Deploy site"

## 安全说明

- 使用与电脑端相同的加密算法
- 仅限超级管理员访问
- 直接连接Supabase数据库
- 所有数据传输使用HTTPS加密

## 浏览器支持

- Chrome (推荐)
- Safari
- Firefox
- Edge

## 开发说明

这是一个纯前端应用，直接连接Supabase数据库。所有加密逻辑与电脑端Electron应用保持一致，确保数据安全性。
