# UI Template Library

Vite、React、TypeScript、Tailwind CSS 与 Lucide 的通用 UI 模板库。

当前状态：Phase 1 已提交；Step 1 的 01 控制台已改用官方 shadcn/ui + Recharts，等待肉眼验收。02–04 仍为目录骨架。

## 目录

```text
.agents/skills/                 三个仓库级 UI 技能
docs/skills.md                 来源、使用方式与安装范围
docs/skills-lock.json           固定上游提交与入口校验值
docs/reviews/                  后续模板的审查记录
packages/tokens/               官方 shadcn neutral 主题镜像
templates/
  01-control-console/          Phase 2
  02-tool-workbench/           Phase 3
  03-data-dashboard/           Phase 3
  04-project-showcase/         Phase 3
AGENTS.md                      协作规则与阶段门禁
DESIGN.md                      设计规范与完整 Token 取值
```

每个模板预留 public/、src/components/、src/hooks/、src/services/、src/styles/。01 验收后再实现其余模板。

## 接入约定

每个模板使用自己的 src/services/adapter.ts 提供全部业务数据与操作，src/services/contracts.ts 固定接口。Phase 1 只保留目录，不预定义尚未经模板需求验证的业务契约。

模板可从根目录启动，也可单独提取。每个已实现模板可直接 degit 后 npm install && npm run dev，无根目录依赖。修改源 Token 后运行 npm run tokens:sync；提交前运行 npm run tokens:check。

## 发布

当前未绑定 GitHub remote，未推送。项目源码许可证待所有者选择；第三方技能保留自身许可与来源记录，不能将根项目许可覆盖第三方文件。

## 预览 01

```powershell
cd templates/01-control-console
npm install
npm run dev
```

已安装依赖后，也可在仓库根目录直接 npm run dev。根目录 npm run build 会先检查 Token 副本一致性，再构建 01；npm run typecheck / npm test 分别执行类型检查与 Adapter 行为测试。

接入说明见 templates/01-control-console/README.md，设计与交互审查见 docs/reviews/01-control-console.md。
