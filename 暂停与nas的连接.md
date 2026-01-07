## 暂停与 NAS 的连接，回到本地存储

要想暂时切断 NAS 连接并恢复到本地存储（即存回 Strapi 项目文件夹下的 `public/uploads` 目录），你不需要删除任何代码，只需要把之前的配置**"注释掉"**即可。

Strapi 的默认行为就是"本地存储"，所以一旦你注释掉 AWS S3 的配置，它就会自动回退到默认状态。

### 第一步：注释掉 config/plugins.ts

打开 `config/plugins.ts`，把我们之前写的 `upload` 配置块全部注释掉。

在 VS Code 中，你可以选中那一大段代码，然后按快捷键 `Ctrl + /`，或者手动添加 `/* ... */`。

修改后的文件应该长这样：

```typescript
module.exports = ({ env }) => ({
  // 👇 整个 upload 配置块被注释掉了
  /*
  upload: {
    config: {
      provider: 'aws-s3',
      providerOptions: {
        baseUrl: `${env('NAS_ENDPOINT')}/${env('NAS_BUCKET')}`,
        s3Options: {
          credentials: {
            accessKeyId: env('NAS_ACCESS_KEY'),
            secretAccessKey: env('NAS_SECRET_KEY'),
          },
          region: env('NAS_REGION'),
          endpoint: env('NAS_ENDPOINT'),
          forcePathStyle: true,
          params: {
            Bucket: env('NAS_BUCKET'),
          },
        },
      },
      actionOptions: {
        upload: {},
        uploadStream: {},
        delete: {},
      },
    },
  },
  */
  // 👆 注释结束
});
```

（注意：如果你这个文件里本来就只有 `upload` 这一个配置，注释完后它可能就剩个空壳 `module.exports = ({ env }) => ({});`，这也是完全合法的。）

### 第二步：重启 Strapi（必须）

修改配置后，必须重启服务才能生效。

1. 在终端按 `Ctrl + C` 停止服务。
2. 输入 `npm run develop` 重新启动。

### 第三步：验证本地存储

1. 去 Strapi 后台上传一张新图片。
2. 查看图片链接：
   - 新图片的链接不再是 `http://192.168...` 开头。
   - 变成了相对路径：`/uploads/你的图片名.jpg` （在浏览器里会自动补全为 `http://localhost:1337/uploads/...`）。
3. 查看物理文件：
   - 回到你的 VS Code。
   - 在左侧文件列表中，展开 `public` -> `uploads` 文件夹。
   - 你应该能看到刚刚上传的那张图片文件出现在这里。

## 💡 重要提示

### 关于旧图片：

- 你之前传到 NAS 里的那些图片，在数据库里的记录依然指向 NAS（`http://192.168.1.215...`）。
- 只要你的 NAS 和 MinIO 容器还开着，Strapi 依然能正常显示那些旧图片（因为链接是绝对路径）。
- 但是你无法在 Strapi 后台删除那些旧图片了（因为现在的 Strapi 已经"失忆"了，不知道怎么连 NAS 去删文件）。

### 如何切回 NAS：

- 只需要把 `config/plugins.ts` 里的注释符号 `/* */` 去掉。
- 再次重启 Strapi，一切就又回到了 NAS 模式。

### .env 文件：

- 不需要动。虽然里面存了 NAS 的账号密码，但因为代码被注释了，Strapi 不会去读取它们，放在那里没影响。
