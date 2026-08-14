# dsh-plugin-reasoning-effort

DSH Web 设置页插件：为通过「设置 → 模型」接入的**第三方模型**（`llm-pi-ai` 提供方路由）配置推理等级，解决“接入的第三方模型不能调整推理等级”的问题。

## 背景

模型选择器里的「推理等级」菜单来自模型目录的 `reasoning` 元数据。手工声明的第三方模型（自定义提供方卡片添加的）默认不带 `reasoningEfforts` 声明，因此适配器报告它“不提供推理等级”，选择器里就没有等级菜单。`settings.yaml` 一直支持按模型声明 `reasoningEfforts`（等级 → 线上参数拼写），但设置界面刻意没有暴露这个配置项——本插件补上这块 UI。

## 功能

在设置面板新增「推理等级」页（位于「模型」之后）：

- 列出所有已接入的 `llm-pi-ai` 路由及其模型，并显示每个模型当前在选择器里的状态（已提供的等级 / 未提供）。
- 每个模型三种配置模式：
  - **默认（不配置）**：清除声明，回落到目录/适配器默认；
  - **非推理模型**：写 `reasoningEfforts: false`；
  - **自定义等级**：勾选 Off/Minimal/Low/Medium/High/Xhigh/Max 并填写每个等级发送的线上参数值（Off 可留空 = 不发送参数）；提供“填入 OpenAI 标准值”一键预设。
- 路由级设置：
  - **默认推理等级**（`reasoning`）：该路由所有推理模型的默认等级；
  - OpenAI 兼容端点（`openai-completions`）专用的 **compat 开关**：`thinkingFormat`（推理参数方言）与 `supportsReasoningEffort`。

所有写入走 `settings.mutate` 路径操作，由宿主适配器（`dsh-llm-pi-ai`）即时校验——非法配置会被拒绝并显示原因，不会写坏配置。保存后选择器立即生效（`llm/adapters-updated` 事件推送刷新）。

> 实现注意：`settings.mutate` 的路径应用不支持数组下标——wire schema 要求 path 全部是字符串，且 seam 的 `applyPathOp` 逐层只遍历 plain object，路径中间遇到数组会整体替换为对象。因此对 `models` 数组里的条目，本插件采用**叶子级整数组替换**（一次 `set` 替换该路由整个 `models` 数组，仅改目标条目）；目录路由的 `modelOverrides` 是 dict，正常按路径写。可用 `node scripts/simulate-ops.cjs` 以宿主真实 schema 验证写入策略。

## 目录结构

```
reasoning-effort/
├─ package.json        # dsh.bundle.patch + dsh.client 双面声明
├─ cordis.patch.yml    # bundle 补丁：把本插件插为 loader 条目
└─ lib/
   ├─ index.js         # 宿主半体（无宿主行为，空 apply）
   └─ client.js        # 浏览器半体（window.__ModuleLoader__ 工厂格式）
```

浏览器 bundle 是手写的 `window.__ModuleLoader__.load` 工厂，只通过运行时模块表
`require` 平台种子模块（`react`、`react/jsx-runtime`、`@deepseek-ai/dsh-client-ui-primitives`、
`@deepseek-ai/dsh-client-web-react`、`@deepseek-ai/dsh-client-schema-form`）和已注册的
roster 包（`@deepseek-ai/dsh-client-runtime/client`），不携带任何跨插件构建期值导入。

## 安装

```sh
dsh plugin --profile web add link:<本目录绝对路径>
# 重启 web 服务：
dsh web
```

`dsh plugin` 会把依赖写入 profile 的 `package.json`，并把本包（声明了 `dsh.bundle.patch`）
追加进 `dsh.profile.bundles` 补丁层。**新插件需要重启 web 服务才能生效**（宿主端
client-modules 在激活时扫描插件集合）。之后修改 `lib/client.js` 只需刷新页面
（bundle 以 `no-cache` 提供，rev 只是缓存戳）。

## 典型用法：OpenAI 兼容推理模型

例如通过网关接入的 `gpt-5.6-sol`（协议 `openai-responses`）：

1. 设置 → 推理等级 → 找到该模型，点「配置」；
2. 选「自定义等级」，点「填入 OpenAI 标准值」（自动填好 off/minimal/low/medium/high/xhigh/max）；
3. 「保存」；
4. 打开输入框的模型选择器选中该模型 → 出现「推理等级」菜单，即可切换等级。

对 `openai-completions` 协议的网关，若其推理参数方言无法被自动识别（如 DeepSeek 风格
的 `thinking` 参数），还需要在该路由的「推理参数方言」里选择对应格式。

## 卸载

```sh
dsh plugin --profile web remove dsh-plugin-reasoning-effort
# 重启 web 服务
```

卸载后已写入的 `reasoningEfforts` 配置仍保留在 settings 里（模型选择器继续有等级菜单）；
如需一并清除，在卸载前先把各模型切回「默认（不配置）」保存，或直接编辑 settings 文件。
