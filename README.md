# 初霁 Chuji

[![CI](https://github.com/limitcool/chuji/actions/workflows/ci.yml/badge.svg)](https://github.com/limitcool/chuji/actions/workflows/ci.yml)

[apps.init.cool](https://apps.init.cool) 与 [jiyue.init.cool](https://jiyue.init.cool) 的静态站点仓库，使用 pnpm workspace 与 Astro 构建。

## 目录结构

```text
chuji/
├── packages/
│   └── ui/           # @chuji/ui：五套主题配色、离线字体、页眉页脚与基础交互
└── apps/
    ├── hub/          # apps.init.cool
    └── jiyue/        # jiyue.init.cool（构建时从 GitHub Releases 拉取最新版本与下载链接）
```

配色令牌取自 [jiyue](https://github.com/limitcool/jiyue) 仓库的 `design/tokens.json`（墨、纸、苔、石墨、雾）。

## 本地开发

```powershell
pnpm install
pnpm dev:hub       # http://localhost:4174
pnpm dev:jiyue     # http://localhost:4173
pnpm build         # 构建全部站点至各自 dist/
```

## 部署

两个子域共用此仓库，通过 Cloudflare Pages 分别构建静态产物：

| 域名 | Root directory | Build command | Output directory |
| --- | --- | --- | --- |
| `apps.init.cool` | `/` | `pnpm build:hub` | `apps/hub/dist` |
| `jiyue.init.cool` | `/` | `pnpm build:jiyue` | `apps/jiyue/dist` |

Astro 6 需要 Node 22 及以上版本；在 Cloudflare Pages 中配置 `NODE_VERSION=22`。
