# Directed Graph

跨平台桌面有向图绘制工具。通过直观的交互快速创建节点和有向边，适用于头脑风暴、教学设计、项目规划等场景。

## 功能

- **节点创建**：双击画布空白区域创建节点，Tab 键从选中节点快速创建关联子节点
- **有向边**：从节点边缘拖拽到另一节点创建贝塞尔曲线边，双击边可编辑文字标签
- **拖拽移动**：自由拖拽节点，靠近其他节点时自动吸附对齐，关联边实时跟随
- **缩放平移**：滚轮缩放（以鼠标位置为中心），右键拖拽平移画布
- **撤销**：Ctrl+Z 撤销任意操作（节点/边的新建、移动、删除等）
- **自动布局**：一键格式化，自动排列节点位置、减少边交叉
- **DAG 化**：检测环路，对无环图按拓扑层级从左到右排列
- **文件保存/加载**：JSON 格式的 `.dg` 文件，支持新建、打开、保存
- **跨平台**：支持 macOS、Windows、Linux

## 技术栈

| 层级 | 技术 |
|------|------|
| 桌面壳 | Electron 42 |
| UI 框架 | React 18 + TypeScript 6 |
| 打包器 | Vite 8 |
| 渲染引擎 | 自研 HTML5 Canvas（无第三方依赖） |
| 状态管理 | Zustand 5 |
| 构建 | electron-builder 26 |

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发环境（Vite HMR + Electron）
npm run dev

# 类型检查
npm run typecheck

# 运行测试
npm test

# 生产构建（当前平台）
npm run build
```

## 项目结构

```
src/
├── main/                 # Electron 主进程
│   ├── main.ts           # 窗口创建、应用生命周期、关闭前检查
│   ├── ipc.ts            # IPC handler：文件对话框、文件读写
│   └── menu.ts           # 原生菜单
├── renderer/             # React 渲染进程
│   ├── components/       # UI 组件
│   │   ├── GraphCanvas.tsx      # Canvas 容器 + 事件处理
│   │   ├── TextEditOverlay.tsx  # 文字编辑浮层
│   │   └── Toast.tsx            # 提示消息
│   ├── canvas/           # Canvas 渲染引擎
│   │   ├── Renderer.ts   # 主渲染器（RAF 循环）
│   │   ├── Camera.ts     # 视口变换（缩放/平移）
│   │   ├── NodeRenderer.ts   # 节点绘制
│   │   ├── EdgeRenderer.ts   # 贝塞尔曲线 + 箭头
│   │   ├── GridRenderer.ts   # 背景网格
│   │   ├── HitTest.ts    # 碰撞检测
│   │   ├── SnapSystem.ts # 吸附对齐
│   │   └── InputManager.ts   # 事件分发
│   ├── graph/            # 数据结构与算法
│   │   ├── layout.ts     # 自动布局
│   │   ├── dagLayout.ts  # DAG 布局
│   │   └── validator.ts  # 环检测
│   ├── store/            # 状态管理
│   │   ├── graphStore.ts # 节点/边 CRUD
│   │   ├── uiStore.ts    # 选中状态、相机、交互模式
│   │   └── historyStore.ts   # Undo 栈
│   └── io/               # 文件读写
│       ├── serializer.ts # .dg 序列化/反序列化
│       └── fileOps.ts    # IPC 调用封装
└── shared/               # 主进程/渲染进程共享
    ├── types.ts          # 核心类型
    ├── constants.ts      # 常量
    └── ipcChannels.ts    # IPC 通道名
```

## 交互说明

| 操作 | 方式 |
|------|------|
| 创建节点 | 双击画布空白区域 |
| 快速创建子节点 | 选中节点后按 Tab |
| 编辑文字 | 双击节点或边 |
| 确认编辑 | Enter |
| 取消编辑 | Escape |
| 删除 | 选中后按 Backspace，或右键点击 |
| 移动节点 | 拖拽 |
| 创建边 | 从节点边缘拖拽到另一节点 |
| 平移画布 | 右键拖拽 |
| 缩放 | 滚轮 |
| 撤销 | Ctrl+Z |
| 保存 | Ctrl+S |
| 打开 | Ctrl+O |
| 新建 | Ctrl+N |
| 自动布局 | Ctrl+F |

## 文件格式

`.dg` 文件为 JSON 格式：

```json
{
  "version": 1,
  "nodes": [
    { "id": "n1", "label": "概念 A", "x": 100, "y": 200, "width": 120, "height": 40 }
  ],
  "edges": [
    { "id": "e1", "source": "n1", "target": "n2", "label": "推导出" }
  ]
}
```

## 构建发布

```bash
# macOS (.dmg)
npm run build -- --mac

# Linux (.deb + .AppImage)
npm run build -- --linux

# Windows (.exe)
npm run build -- --win
```

构建产物输出到 `release/` 目录。

## 灵感来源

https://github.com/graphif/project-graph

## 许可

MIT License
