# Rsbuild project

## Setup

Install the dependencies:

```bash
npm install
```

## Get started

Start the dev server, and the app will be available at [http://localhost:3000](http://localhost:3000).

```bash
npm run dev
```

Build the app for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## 远程页面管理

启动 Host 后，打开 [远程页面管理](http://localhost:3000/remotes)。列表来自 `public/remotes.json`。添加时填写 Remote 名称、入口 URL 和暴露模块（如 `./Page`），使用 `remoteEntry.js` 时可填写入口全局名称。保存后，点击顶部菜单中的 Remote 名称或新条目旁的「打开」即可访问。

`npm run dev` 和 `npm run preview` 都会把新增项写入 `public/remotes.json`。可以设置 `REMOTE_CONFIG_PATH` 指向一份已有且可写的配置文件。仅托管 `dist` 时，需另外提供读取配置和保存新增项的接口。

## Learn more

To learn more about Rsbuild, check out the following resources:

- [Rsbuild documentation](https://rsbuild.rs) - explore Rsbuild features and APIs.
- [Rsbuild GitHub repository](https://github.com/web-infra-dev/rsbuild) - your feedback and contributions are welcome!
