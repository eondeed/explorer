# EonDeed 区块浏览器

[explorer.eondeed.com](https://explorer.eondeed.com) 的网页，用 Vite 和 React 写。数据来自后端 `rwascan`，它在 [eondeed/eondeed](https://github.com/eondeed/eondeed) 仓库，跟随节点并提供查询接口。

```
src/            页面。文字在 src/i18n/，版面结构在 src/layout.tsx，样式在 src/index.css
packages/       和官网、钱包共用的界面包，来自 eondeed/web-kit
scripts/        裁标题字体
```

## 开发

需要 Node 22 和 pnpm 10。

```bash
pnpm install
```

不起节点，只看界面（数据是编的，页面顶上有“演示数据”的提示）：

```bash
pnpm dev:mock
```

接真的节点：先在 eondeed 仓库里起 `rwascan`。多个节点用逗号隔开，第一个用来建索引，全部都会出现在“节点”页。

```bash
go run ./cmd/rwascan --rpc http://127.0.0.1:8545
```

再在这里起网页。`rwascan` 不在本机 8088 端口的话，用环境变量 `RWASCAN_URL` 换。

```bash
pnpm dev
```

提交之前：

```bash
pnpm typecheck && pnpm test && pnpm build
```

演示时不想开两个进程，可以让 `rwascan` 直接提供打包好的 `dist/`，然后打开 <http://127.0.0.1:8088>：

```bash
go run ./cmd/rwascan --rpc http://127.0.0.1:8545 --static <这个仓库>/dist
```

## 几个约定

- 颜色、logo、版式和中英文的规则三个界面共用，写在 [packages/README.md](packages/README.md)，那里也写了怎么改 `packages/`。
- 按 `/` 定位到搜索框，方向键选择匹配项，回车打开详情，Esc 收起结果。
- 中文大标题用思源黑体 Bold，只带词典里出现过的字。改了中文词典以后，如果测试提示缺字，就重新裁一次（参数是本机的思源黑体可变字体）：

  ```bash
  pnpm font ~/Library/Fonts/NotoSansSC-VariableFont_wght.ttf
  ```

## 自动检查

向 `main` 推送提交或提出拉取请求时，GitHub Actions 会运行类型检查、测试和构建。
