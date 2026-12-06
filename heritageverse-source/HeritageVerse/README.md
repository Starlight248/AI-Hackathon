# HeritageVerse — AI Living Digital Museum

> Where History Comes Alive.
>
> 让历史不只是被观看，而是被体验。

---

## Run the Muzium Negara demo

Requires Node.js 22.12 or later. From the project root:

```sh
npm --prefix frontend ci
npm --prefix backend ci
npm --prefix frontend run build
npm --prefix backend start
```

Open `http://localhost:3000` to view the full-screen illustrated map of Malaysia. Zoom with the wheel or a pinch, or drag to pan. Select the Muzium Negara pin to view the museum introduction. Use the upper-left arrow to return to the map. The lower-right globe switches the introduction between Malay, English, and Chinese. The introduction photo is the entrance reference supplied for the demo. [Photo reference via Traveloka](https://www.traveloka.com/en-my/explore/activities/best-place-for-school-trip-in-malaysia/384852).

The map uses [Natural Earth](https://www.naturalearthdata.com/) boundaries and [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) for relief. Its museum pins are representative locations from Malaysia’s states and federal territories.

The virtual floor plan follows the [museum directory](https://www.muziumnegara.gov.my/sites/default/files/2024-01/Direktori%20Muzium.pdf). The floor dimensions, interiors, and exhibit models are illustrative. Wayang Kulit, Gasing, and Wau Bulan are supplementary cultural displays from the project brief.

### Connect the Visit transition to the 3D world

The **Visit** button in the museum introduction plays an approach toward the entrance, fades to black, and then returns to the introduction in the preview so the animation can be replayed.

In the combined project, mount `frontend/src/components/MuseumVisitTransition.tsx` over the current screen when **Visit** is selected. The component loads its CSS and uses `frontend/public/assets/muzium-negara-entrance.webp`. Its `onComplete` callback runs when the screen is fully covered. Mount the 3D world behind the transition in this callback. Return a promise if the world needs to finish loading or render its first frame before the fade reveals it. The callback receives an `AbortSignal` so loading can be cancelled if the transition is dismissed. Remove the overlay in `onFinished`.

```tsx
{visiting && (
  <MuseumVisitTransition
    onComplete={async signal => {
      await showWorldAndWaitUntilReady(signal);
    }}
    onFinished={() => setVisiting(false)}
  />
)}
```

Here `showWorldAndWaitUntilReady` is the combined project's 3D entry handler. Keep the transition mounted while replacing the introduction with the 3D scene.

### Guide API

`POST /api/guide` accepts a JSON body with `question` and optional `exhibitId`, `gallery`, and `previousTopic`. It returns `answer`, `sources`, `topicId`, and `mode`. The guide searches the local JSON in `backend/knowledge/artifacts.json` and `backend/knowledge/museum.json`. The demo can return retrieved records directly. To enable OpenAI replies, copy `backend/.env.example` to `backend/.env`, set `OPENAI_API_KEY`, and restart the backend. The model calls the read-only `search_museum_knowledge` function and answers with citations to the returned records. Run `npm --prefix backend test` to verify the function call and the local response when the provider is unavailable.

### Frontend and exhibit models

The frontend uses React, Vite, TypeScript, Tailwind CSS, Three.js, and React Three Fiber. Each exhibit loads a GLB from `frontend/public/models/<exhibit-id>.glb` in both the gallery and the model viewer. The bundled GLBs are illustrative exports from the prototype's procedural geometry.

To use a [Hi3D](https://docs.hi3d.ai/) model, export it to GLB and replace the file under the same exhibit ID. For a separate glTF file, set the exhibit's `model` path in `backend/knowledge/museum.json` and place the model and its companion files under `frontend/public`. A rebuild picks up the replacement.

The project brief below describes the original hackathon concept.

---

## 1. Project Overview 项目概述

| 项目 | 内容 |
|---|---|
| Project Name | HeritageVerse |
| Track | Track 1 — Hi3D |
| Team Size | 5 Members |
| Development Time | 180 Minutes |
| Platform | Web Application |
| Theme | Malaysian Cultural Heritage |
| Core Technology | Hi3D + MCP + AI Agent + Three.js |
| Target Users | Students, Teachers, Tourists, Museums |

### Project Vision

HeritageVerse 是一个由 AI Agent 驱动的互动式 3D 数字博物馆，旨在通过生成式 AI、3D 可视化和自然语言交互，让马来西亚传统文化变得更加生动、易于理解和探索。

用户不仅能够观看文物，还可以通过自然语言指令，让 AI 控制展品、摄像机、灯光以及互动动画，从而体验文化文物的实际用途。

---

## 2. Problem Statement 问题陈述

传统博物馆及现有数字博物馆存在以下问题：

- 实体博物馆受到地理位置与开放时间限制。
- 珍贵文物无法随意触摸和操作。
- 静态文字介绍缺乏互动性。
- 年轻群体对传统文化的参与度有限。
- 传统数字展览的制作成本较高。
- 普通 AI 可以介绍文化知识，但无法直接提供空间互动体验。

### Proposed Solution

结合 Hi3D、MCP、AI Agent 和实时 3D 渲染，建立一个能够理解用户需求并执行场景操作的数字博物馆。

---

## 3. Unique Selling Point 核心差异化

### Traditional AI

- 提供文字解释。
- 回答历史问题。
- 生成图片及模型。

### HeritageVerse

- 感知用户当前观察的文物。
- 根据可信文化资料回答问题。
- 通过工具调用控制 3D 场景。
- 启动文物互动体验。
- 将静态文物转化为动态文化展示。

核心创新：

**Context-Aware AI + Interactive 3D + Living History**

普通 AI 告诉用户历史是什么，而 HeritageVerse 让用户亲自体验历史。

---

## 4. MVP Scope 最小可行产品

### P0 — Must Have

- [ ] 单页面数字博物馆
- [ ] 固定 3D 虚拟展厅
- [ ] 至少一个 Hi3D 生成的文物模型
- [ ] 点击选择文物
- [ ] 旋转及放大文物
- [ ] AI Curator Chat Panel
- [ ] AI 感知当前选中的文物
- [ ] 基于知识库的文物问答
- [ ] AI 控制摄像机
- [ ] AI 启动至少一个文物互动动画

### P1 — Nice to Have

- [ ] 三件完整的 3D 文物
- [ ] Gasing 旋转动画
- [ ] Wau Bulan 飞行动画
- [ ] 多语言 AI 导览
- [ ] AI 语音讲解
- [ ] 文化知识测验
- [ ] 展厅背景音乐

### P2 — Future Development

以下功能不属于本次比赛的开发范围：

- WASD 自由移动
- 多人在线博物馆
- VR / AR Support
- 用户注册及登录
- 数据库管理系统
- 实时生成整个博物馆
- AI 自动策展
- 用户上传文物
- 完整历史场景重建

---

## 5. Museum Artifacts 展品设计

| Artifact | Description | Interaction | Priority |
|---|---|---|---|
| Wayang Kulit | 马来西亚传统皮影戏 | 光影表演、皮影移动 | P0 |
| Gasing | 马来西亚传统陀螺 | 旋转动画 | P1 |
| Wau Bulan | 马来西亚传统月亮风筝 | 升空及摆动 | P1 |

### Main Artifact — Wayang Kulit

Wayang Kulit 作为主要展示文物，也是项目的核心 Wow Factor。

Exhibition Mode：

- 展示 Hi3D 生成的皮影模型。
- 用户可以旋转及观察细节。
- AI 提供文化背景介绍。

Experience Mode：

- 摄像机自动移动。
- 环境灯光变暗。
- 开启皮影戏光源。
- 皮影模型在幕布前移动并产生投影。
- AI 讲解皮影戏的表演方式。

所有 AI 生成的文物应标明为 AI Reconstruction，而非真实文物的精确数字扫描。

---

## 6. User Journey 用户体验流程

1. 用户进入 HeritageVerse 网站。
2. 系统展示 3D 博物馆。
3. 用户点击 Wayang Kulit。
4. 摄像机自动聚焦文物。
5. 系统显示文物基本资料。
6. 用户向 AI Curator 提问。
7. AI 获取当前文物及相关文化知识。
8. 用户要求体验文物的使用方式。
9. AI 调用工具控制场景。
10. 系统启动皮影戏互动动画。
11. AI 根据可信资料进行讲解。

### Example Prompt

User:

> What is this artifact?

AI:

> This is Wayang Kulit, a traditional form of shadow puppetry. Would you like to see how it works?

User:

> Yes, show me how it works.

AI:

> Let me bring this artifact to life.

随后，3D 场景自动进入皮影戏表演模式。

---

## 7. System Architecture 系统架构

```mermaid
flowchart TD
    U[Visitor] --> F[React Frontend]
    F --> S[Three.js Museum]
    F --> C[AI Chat Panel]
    C --> B[Node.js Backend]
    B --> A[AI Curator Agent]
    A --> M[MCP Client]
    M --> T[Museum MCP Tools]
    T --> K[Cultural Knowledge Base]
    T --> R[Scene Action Response]
    R --> F
    F --> I[Interaction Engine]
    I --> S
    H[Hi3D MCP] --> G[GLB Assets]
    G --> S
```

### Architecture Principles

- Hi3D 负责生成 3D 文物资产。
- AI Agent 负责理解用户意图。
- MCP 负责标准化工具接入。
- Three.js 负责渲染及执行场景操作。
- 本地知识库负责提供可信文化资料。
- Backend 通过 HTTP 返回 AI 回复和场景操作指令。

Hi3D 模型在开发期间生成并缓存，不依赖比赛现场实时生成。

---

## 8. Technology Stack 技术栈

| Component | Technology |
|---|---|
| Frontend | React + Vite |
| Language | TypeScript / JavaScript |
| UI Styling | Tailwind CSS |
| 3D Engine | Three.js |
| React 3D Integration | React Three Fiber |
| 3D Assets | Hi3D |
| Model Format | GLB / glTF |
| Backend | Node.js + Express |
| AI Model | Available LLM API |
| Tool Integration | MCP / Function Calling |
| Knowledge Base | Local JSON |
| State Management | React State |
| Animation | Three.js / GSAP |
| Communication | HTTP REST API |
| Version Control | GitHub |
| Development Environment | VS Code / AI Coding Assistant |

### Design Constraints

- 不使用复杂数据库。
- 不自行训练 AI Model。
- 不开发复杂的物理引擎。
- 不使用 WebSocket，除非确实必要。
- 不开发多个页面。
- 优先确保本地 Demo 正常运行。

---

## 9. MCP Integration

### 9.1 Hi3D MCP

用途：

- 根据文物参考图片生成 3D 模型。
- 下载 GLB 模型。
- 为博物馆提供展示资产。

Hi3D MCP Endpoint（比赛开始时验证）：

```text
https://agent.hi3d.ai/mcp
```

需要提前验证：

- OAuth Authentication
- API Credits
- MCP Client Compatibility
- Model Generation
- GLB Export

### 9.2 Museum MCP

自定义 MCP Server 负责博物馆的交互能力。

| Tool | Description |
|---|---|
| get_artifact_info | 获取文物知识 |
| get_current_artifact | 获取当前文物 |
| focus_artifact | 聚焦指定展品 |
| play_experience | 启动文物互动 |
| reset_scene | 恢复展厅状态 |

### Recommended Minimum Tools

三个小时内优先完成以下三个工具：

```text
get_artifact_info(id)
focus_artifact(id)
play_experience(id)
```

AI Agent 调用工具后，Backend 返回操作指令，由 Frontend 实际执行场景变化。

若自定义 MCP Server 未能完成，则采用普通 Function Calling 作为备用方案，并如实说明实际使用的技术。

---

## 10. API Design 接口设计

### POST /api/chat

Request:

```json
{
  "message": "Show me how this works.",
  "currentArtifact": "wayang",
  "mode": "exhibition"
}
```

Response:

```json
{
  "message": "Let me show you how Wayang Kulit works.",
  "actions": [
    {
      "type": "focus",
      "target": "wayang"
    },
    {
      "type": "play_experience",
      "target": "wayang"
    }
  ]
}
```

### Supported Actions

| Action | Function |
|---|---|
| focus | 摄像机聚焦 |
| play_experience | 启动互动动画 |
| stop_experience | 停止互动动画 |
| rotate | 旋转文物 |
| reset | 恢复默认状态 |

Frontend 必须验证 action 类型与文物 ID，只执行预先允许的操作。

不得直接执行 AI 生成的任意代码。

---

## 11. Knowledge Base 知识库

使用本地 JSON 文件存储文物资料，不需要 Vector Database。

```json
{
  "id": "wayang",
  "name": "Wayang Kulit",
  "category": "Traditional Performing Arts",
  "model": "/models/wayang.glb",
  "description": "Traditional shadow puppetry.",
  "history": "",
  "culturalSignificance": "",
  "source": "",
  "experience": "shadow_play",
  "aiReconstruction": true
}
```

### Knowledge Base Rules

- 使用可信且有授权的文化资料。
- 优先参考官方博物馆及文化机构。
- 保存资料来源链接。
- 不允许 AI 编造历史事实。
- 缺乏资料时，AI 应明确说明。
- 区分历史事实与 AI 生成的视觉重建。

---

## 12. AI Curator System Prompt

```text
You are HeritageVerse, an AI museum curator
specializing in Malaysian cultural heritage.

Your responsibilities:

1. Explain cultural artifacts using the
   provided verified knowledge base.

2. Understand the visitor's current
   selected artifact.

3. Use available tools when the visitor
   requests an interactive experience.

4. Provide concise and engaging
   explanations suitable for visitors.

5. Respond in the user's language.

6. Never fabricate historical facts.

7. If information is unavailable,
   acknowledge the limitation.

8. Only request supported scene actions.

9. Never claim an action succeeded
   before receiving execution confirmation.

Your goal is to help visitors experience
history, not merely read about it.
```

---

## 13. UI/UX Design

### Main Page Layout

```text
+--------------------------------------------+
| HERITAGEVERSE       Explore       Language |
+----------------------------+---------------+
|                            | AI CURATOR    |
|                            |               |
|                            | Artifact Info |
|       3D MUSEUM            |               |
|                            | Chat History  |
|       INTERACTIVE          |               |
|       VIEWPORT             | Experience    |
|                            | Button        |
|                            |               |
|                            | Chat Input    |
+----------------------------+---------------+
| Wayang Kulit | Gasing | Wau Bulan           |
+--------------------------------------------+
```

### Design Style

- Dark Museum Theme
- Warm Golden Lighting
- Minimalist Interface
- Premium Exhibition Atmosphere
- Cinematic Camera Movement

### Color Palette

| Usage | Color |
|---|---|
| Background | #151618 |
| Panel | #242527 |
| Primary Accent | #C4AB7E |
| Main Text | #F4EEE3 |
| Secondary Text | #A1A1AA |

3D Viewport 是主要内容，AI Chat 作为辅助交互，不应占据整个页面。

---

## 14. Project Structure

```text
HeritageVerse/
├── frontend/
│   ├── public/
│   │   ├── models/
│   │   │   ├── wayang.glb
│   │   │   ├── gasing.glb
│   │   │   └── wau.glb
│   │   └── textures/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Museum.tsx
│   │   │   ├── Artifact.tsx
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── ArtifactPanel.tsx
│   │   │   └── CameraController.tsx
│   │   ├── experiences/
│   │   │   ├── ShadowPlay.tsx
│   │   │   └── GasingSpin.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── museum.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── backend/
│   ├── server.js
│   ├── agent.js
│   ├── mcp/
│   │   ├── server.js
│   │   └── tools.js
│   ├── knowledge/
│   │   └── artifacts.json
│   ├── .env.example
│   └── package.json
├── presentation/
├── .gitignore
└── README.md
```

---

## 15. Team Roles 五人团队分工

### Member 1 — 3D Developer

Responsibilities:

- 搭建固定虚拟展厅。
- 创建地板、墙壁和展台。
- 导入 GLB 模型。
- 配置灯光和阴影。
- 实现摄像机聚焦。
- 实现展品旋转及放大。

Assigned Files:

```text
Museum.tsx
Artifact.tsx
CameraController.tsx
```

Deliverable:

一个能够正常展示及选择文物的 3D 博物馆。

### Member 2 — AI & MCP Developer

Responsibilities:

- 接入 LLM API。
- 编写 AI Curator System Prompt。
- 接入 MCP Client。
- 实现 Museum Tools。
- 读取文物知识库。
- 返回标准 JSON 场景指令。
- 管理 API Key。

Assigned Files:

```text
backend/server.js
backend/agent.js
backend/mcp/
```

Deliverable:

能够理解用户问题并调用工具的 AI Agent。

### Member 3 — Frontend & Integration Developer

Responsibilities:

- 建立 React 项目。
- 开发网站 UI。
- 实现 Chat Panel。
- 实现文物选择栏。
- 管理当前文物状态。
- 对接 Backend API。
- 负责代码整合。

Assigned Files:

```text
App.tsx
ChatPanel.tsx
ArtifactPanel.tsx
services/api.ts
types/museum.ts
```

Deliverable:

完整可操作的单页面网站。

### Member 4 — Interaction Developer

Responsibilities:

- 开发 Wayang Kulit Experience。
- 实现皮影移动。
- 实现实时光影效果。
- 实现 Exhibition / Experience Mode。
- 接收 AI 场景操作指令。
- 有时间再增加 Gasing 动画。

Assigned Files:

```text
experiences/ShadowPlay.tsx
experiences/GasingSpin.tsx
```

Deliverable:

至少一个具有视觉冲击力的互动文化体验。

### Member 5 — Asset & Product Lead

Responsibilities:

- 使用 Hi3D 生成 3D 文物。
- 下载及测试 GLB 模型。
- 收集可信文化资料。
- 整理 Knowledge Base。
- 负责时间及进度管理。
- 准备 Pitch Deck。
- 准备备用 Demo Video。
- 负责最终提交。

Assigned Files:

```text
public/models/
backend/knowledge/artifacts.json
presentation/
README.md
```

Deliverable:

完整的文物资产、文化资料及比赛展示材料。

---

## 16. Development Timeline — 180 Minutes

| Time | Member 1 | Member 2 | Member 3 | Member 4 | Member 5 |
|---|---|---|---|---|---|
| 0–10 min | 统一接口 | 统一接口 | 初始化项目 | 统一接口 | 分工管理 |
| 10–30 min | 展厅框架 | LLM/MCP 测试 | UI 框架 | 动画原型 | Hi3D 生成 |
| 30–60 min | 3D 展厅 | AI Agent | Chat Panel | 皮影戏效果 | 模型及资料 |
| 60–90 min | 模型导入 | Tool Calling | 第一次整合 | 动画接口 | 知识库 |
| 90–120 min | 摄像机 | AI 场景控制 | API 整合 | 完整互动 | Pitch Deck |
| 120–130 min | 修复问题 | 修复问题 | 完成整合 | 完成动画 | 测试 |
| 130–150 min | Bug Fix | Bug Fix | UI Polish | Bug Fix | Demo Test |
| 150–165 min | 最终测试 | 最终测试 | 最终测试 | 最终测试 | 录制 Demo |
| 165–180 min | 全队演讲排练及最终提交 | | | | |

### Critical Milestones

- Minute 10：完成分工及接口定义。
- Minute 30：确认 Hi3D 和 LLM 可用。
- Minute 60：所有核心模块能够独立运行。
- Minute 90：完成第一次整合。
- Minute 120：完成端到端互动流程。
- Minute 130：Feature Freeze。
- Minute 150：稳定版本完成。
- Minute 165：备用 Demo Video 完成。
- Minute 180：最终提交。

### Feature Freeze

第 130 分钟后禁止增加新功能，只允许：

- Bug Fix
- Performance Optimization
- UI Polish
- Demo Preparation

---

## 17. GitHub Collaboration

### Branch Strategy

| Member | Branch |
|---|---|
| Member 1 | feature/museum-3d |
| Member 2 | feature/ai-mcp |
| Member 3 | feature/frontend |
| Member 4 | feature/interaction |
| Member 5 | feature/assets |

### Collaboration Rules

- 由 Member 3 管理 main branch 整合。
- 所有人使用统一数据格式。
- 不随意修改其他成员负责的文件。
- 完成功能后及时提交代码。
- 第 90 分钟必须进行第一次整合。
- 不提交 API Key 或 .env 文件。
- 优先使用 placeholder model 进行独立开发，不等待 Hi3D 模型生成完成。
- 定期确认各模块接口保持一致。

---

## 18. Risk Management

| Risk | Backup Plan |
|---|---|
| Hi3D 生成时间过长 | 优先完成一件主打文物并缓存模型 |
| Hi3D Credits 不足 | 减少生成数量 |
| GLB 模型导入失败 | 使用占位模型测试，重新导出资产 |
| 自定义 MCP 接入失败 | 使用 Function Calling |
| AI API 不稳定 | 保留按钮触发的本地互动模式 |
| AI 编造文化知识 | 限制回答范围并提供资料来源 |
| 皮影戏动画复杂 | 简化为模型移动及实时投影 |
| 多个展品来不及 | 只完成 Wayang Kulit |
| 网站部署失败 | Localhost Demo |
| 现场网络故障 | 本地模型、备用录制视频 |
| Git Merge Conflict | 独立模块及指定整合负责人 |
| 时间不足 | 立即停止所有 P1 功能 |

备用方案不能冒充原本未实现的 AI 或 MCP 功能。

---

## 19. Acceptance Criteria 验收标准

### Minimum Successful Demo

- [ ] 网站能够正常打开。
- [ ] 至少一个 Hi3D 模型能够正常展示。
- [ ] 用户能够选择并观察文物。
- [ ] AI 能够识别当前选中的文物。
- [ ] AI 能够基于知识库回答问题。
- [ ] AI 能够返回合法的场景操作指令。
- [ ] Frontend 能够执行对应指令。
- [ ] 至少一个文物互动体验能够运行。
- [ ] 核心体验能够重复执行。
- [ ] 比赛展示材料准备完成。

### Success Definition

用户输入一句自然语言指令后，系统能够完成：

```text
User Prompt
    ↓
AI Understanding
    ↓
Knowledge Retrieval
    ↓
Tool Calling
    ↓
Scene Control
    ↓
Interactive Experience
```

---

## 20. Pitching Strategy 比赛展示策略

### Slide 1 — Introduction

HeritageVerse

Where History Comes Alive.

### Slide 2 — Problem

- Traditional museums have accessibility limitations.
- Static exhibitions lack interaction.
- Cultural knowledge can be difficult to engage with.

### Slide 3 — Solution

AI-powered interactive digital museum using Hi3D and MCP.

### Slide 4 — Live Demo

展示：

1. 进入虚拟博物馆。
2. 点击 Wayang Kulit。
3. 观察 Hi3D 生成的模型。
4. 向 AI 提问。
5. AI 调用工具。
6. 启动皮影戏互动体验。

### Slide 5 — Technology

- Hi3D
- MCP
- AI Agent
- Three.js
- Cultural Knowledge Base

### Slide 6 — Innovation

- Context-Aware AI
- Natural Language Scene Control
- Interactive Cultural Experience
- AI-Generated 3D Assets

### Slide 7 — Future Potential

- Schools
- Museums
- Tourism
- Cultural Preservation
- AI Exhibition Builder

---

## 21. Three-Minute Demo Script

### 0:00–0:30 — Problem

Traditional museums allow us to see history, but visitors rarely get the opportunity to interact with it.

### 0:30–1:00 — Solution

Introducing HeritageVerse, an AI-powered living digital museum that combines Hi3D, MCP, and interactive 3D technology.

### 1:00–1:30 — 3D Showcase

展示虚拟展厅，并选择 Wayang Kulit 模型。

### 1:30–2:00 — AI Curator

输入：

> What is this artifact?

展示 AI 感知当前文物并回答文化知识。

### 2:00–2:30 — Wow Moment

输入：

> Show me how it works.

AI 调用工具，控制摄像机、灯光及皮影戏动画。

### 2:30–3:00 — Conclusion

HeritageVerse transforms cultural heritage from static information into interactive experiences.

We don't just digitize history. We bring it to life.

---

## 22. Business Potential 商业价值

| Target Customer | Value Proposition |
|---|---|
| Museums | 创建互动式数字展览 |
| Schools | 沉浸式文化教育 |
| Tourism Agencies | 数字文化旅游 |
| Cultural Institutions | 文化传播与教育 |
| Exhibition Organizers | 快速建立虚拟展示空间 |

Future Business Model：

- B2B SaaS
- Museum Subscription
- Educational Licensing
- Custom Digital Exhibitions

以上属于未来发展方向，不在本次 MVP 开发范围内。

---

## 23. Official Resources

- Hi3D: https://www.hi3d.ai/
- Hi3D Documentation: https://docs.hi3d.ai/
- MCP: https://modelcontextprotocol.io/
- Three.js: https://threejs.org/
- React Three Fiber: https://r3f.docs.pmnd.rs/
- Vite: https://vite.dev/
- Malaysian Department of Museums: https://www.jmm.gov.my/

---

## 24. Assumptions & Limitations

- 团队共有五名成员。
- 实际开发时间为 180 分钟。
- 假设至少四名成员具备基础开发能力。
- 假设比赛允许使用第三方 AI API 和 MCP。
- Hi3D 账号权限、Credits、MCP 连接及生成速度尚需实际验证。
- 文物模型属于 AI 重建，不保证历史细节完全准确。
- 皮影戏属于简化文化演示，并非完整传统表演复原。
- 所有预估时间取决于团队技术熟练程度。
- 赛前准备工作必须遵守官方比赛规则。

---

## 25. Final Strategy

### One Museum.

### One AI Curator.

### One Amazing Experience.

本次比赛的目标不是建立一个完整的数字博物馆平台，而是在三个小时内完成一个稳定、有创新性、具有视觉冲击力的互动文化体验。

优先完成 Wayang Kulit 的完整交互闭环，再考虑增加其他展品。

**Build Small. Think Big. Deliver a Working Demo.**