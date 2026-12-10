# UI 技能安装记录

核对日期：2026-12-10。安装范围为本仓库 .agents/skills/，没有修改全局技能配置。技能可在下一轮对话中被发现；如界面尚未刷新，直接读取对应 SKILL.md 使用。

| 技能 | 上游 | 用途 |
| --- | --- | --- |
| frontend-design | https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design | 实现时的设计方向与排版 |
| impeccable 4.13.1 | https://github.com/pbakaus/impeccable/tree/ea6c368455ab63a77ae59aabe933fa560691c019/.agents/skills/impeccable | Phase 2 的 critique 与 polish |
| web-design-guidelines 1.1.0 | https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines | Phase 2 的无障碍与交互审查 |

使用系统 skill-installer 将上游技能文件安装到项目目录。三个 SKILL.md 均与上述提交的原始内容逐字节核对；入口 SHA-256 记录于 skills-lock.json。更新时重新核对来源、许可和规范兼容性，不能悄悄追踪 main。

frontend-design 自带 LICENSE.txt；Impeccable 补入上游 LICENSE。web-design-guidelines 的技能目录与仓库根目录未发现明确许可证文件，保留原始来源；公开分发该技能副本前须核实授权，或从发布副本中移除并改为安装说明。

Impeccable 以官方 Codex 手动复制路径安装，没有启用 hook、注册子代理或运行其引擎。其 Windows 入口为 .agents/skills/impeccable/scripts/impeccable.cmd，首次运行可能需要下载引擎。当前只核验了安装文件，不声称引擎可执行或 UI 已通过审查。Phase 2 使用时先读 SKILL.md 并按其可用性规则执行；任何降级须在审查记录中披露。

web-design-guidelines 自带固定版本 references/command.md，检查前读取该文件，不从网络动态拉取规则。其英文标题大小写等偏好不得覆盖本库中文文案与明确设计要求。

## 本地重新安装

技能目录已加入 .gitignore，仅保留本地使用，不随仓库分发。以下命令使用系统 skill-installer；将 INSTALLER 替换为本机该脚本路径：

```powershell
python INSTALLER --repo anthropics/skills --ref c82f95bc9d46711013adb11f692bcd915f559ce0 --path skills/frontend-design --dest .agents/skills
python INSTALLER --repo pbakaus/impeccable --ref ea6c368455ab63a77ae59aabe933fa560691c019 --path .agents/skills/impeccable --dest .agents/skills
python INSTALLER --repo vercel-labs/agent-skills --ref 5a37a6329fbad3666c3207392a6a7c0110e92efb --path skills/web-design-guidelines --dest .agents/skills
```

无需安装这些技能也能安装、开发和构建模板。
