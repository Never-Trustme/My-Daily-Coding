# CLAUDE.md

本项目是一个基于 Vite + React + TypeScript 的现代风格网页版俄罗斯方块小游戏。

## Git 提交规范

- 遵循 Conventional Commits，使用简洁清晰的中文描述。
- 常用类型：`feat:`（新功能）、`fix:`（缺陷修复）、`style:`（样式/UI 调整）、`docs:`（文档）、`chore:`（构建/配置/杂项）、`refactor:`（重构）。
- 示例：`feat: 实现七种方块与旋转逻辑`、`style: 优化游戏面板霓虹视觉`。
- 只做本地 `git commit`，不要执行 `git push`。

## 分步存档原则

- 每完成一个独立的里程碑功能并验证构建无报错后，主动执行 `git status` 检查改动。
- 确认无误后执行 `git add` 和 `git commit` 进行本地存档。
- 提交信息与本里程碑内容对应，避免把无关文件混入提交。

## 架构规范

- 将游戏核心逻辑（棋盘状态、碰撞检测、消行计分等）与 React UI 渲染组件解耦。
- 核心逻辑放在独立的纯 TypeScript 模块中，不依赖 React，便于测试与复用。
- React 组件只负责渲染与交互，通过清晰的接口调用核心逻辑。
