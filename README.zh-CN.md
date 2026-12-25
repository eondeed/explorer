# EonDeed 区块浏览器

**复旦大学 · 分布式系统（SOFT620028） · 学号 25263050046 · 姓名 陶莉**

[![Node.js 22](https://img.shields.io/badge/Node.js-22-417E38?logo=nodedotjs&logoColor=white)](package.json) [![React 19](https://img.shields.io/badge/React-19-087EA4)](pnpm-workspace.yaml) [![pnpm 10](https://img.shields.io/badge/pnpm-10-F69220)](package.json)

[English](README.md) · [接入文档](https://docs.eondeed.com/zh/) · [官网](https://www.eondeed.com) · [区块浏览器](https://explorer.eondeed.com) · [TypeScript SDK](https://github.com/eondeed/sdk) · [自动检查](https://github.com/eondeed/explorer/actions/workflows/deploy.yml)

在 [EonDeed 区块浏览器](https://explorer.eondeed.com)中查询区块、核对交易，或跟踪一张仓单从签发到核销的过程。输入区块高度，或输入区块、交易、仓单或账户地址开头的至少四个十六进制字符即可搜索。模拟器产生的测试活动带有“模拟测试”标记。

界面用 Vite 和 React 开发。后端 `rwascan` 跟随节点建立索引并提供查询接口，源码见[链仓库](https://github.com/eondeed/eondeed)。应用程序可通过 [TypeScript SDK](https://github.com/eondeed/sdk) 查询链上数据。

```text
src/            页面。文字在 src/i18n/，版面结构在 src/layout.tsx，样式在 src/index.css
packages/       和官网、钱包共用的界面包，来自 eondeed/web-kit
scripts/        裁标题字体
```

## 开发

使用 Node.js 22 和 pnpm 10，在仓库根目录安装依赖。

```bash
pnpm install
```

无需启动节点即可预览界面。运行以下命令后打开 <http://localhost:5173>，顶部的“演示数据”提示表示当前显示的是本地生成的数据。

```bash
pnpm dev:mock
```

连接真实节点时，先在链仓库中启动 `rwascan`。多个节点用逗号隔开，第一个用来建索引，全部都会出现在“节点”页。

```bash
go run ./cmd/rwascan --rpc http://127.0.0.1:8545
```

然后回到浏览器仓库启动前端。`rwascan` 不在本机 8088 端口的话，用环境变量 `RWASCAN_URL` 换。

```bash
pnpm dev
```

提交前运行以下检查。

```bash
pnpm typecheck && pnpm test && pnpm build
```

要用一个进程演示，可以让 `rwascan` 直接提供构建好的 `dist/`。在链仓库中执行以下命令，将路径替换为浏览器仓库的实际路径，然后打开 <http://127.0.0.1:8088>。

```bash
go run ./cmd/rwascan --rpc http://127.0.0.1:8545 --static /path/to/explorer/dist
```

## 维护约定

- 颜色、logo、版式和中英文的规则三个界面共用，写在 [packages/README.md](packages/README.md)，那里也写了怎么改 `packages/`。
- 按 `/` 定位到搜索框，方向键选择匹配项，回车打开详情，Esc 收起结果。
- 中文大标题用思源黑体 Bold，只带词典里出现过的字。改了中文词典以后，如果测试提示缺字，就重新裁一次（参数是本机的思源黑体可变字体）：

  ```bash
  pnpm font ~/Library/Fonts/NotoSansSC-VariableFont_wght.ttf
  ```

## 自动检查

向 `main` 推送提交或提出拉取请求时，GitHub Actions 会运行类型检查、测试和构建。
