# 司机入驻 MVP — 实施与测试计划

## 背景

一家物流初创公司需要构建司机注册流程和活动仪表盘，以追踪各获客渠道的转化效果。这是一个 MVP 项目，预算 4–8 小时。技术栈：Next.js App Router + Tailwind CSS + shadcn/ui + Prisma + SQLite。

核心约束（来自 `.clauderules`）：
- **API 优先**：所有业务逻辑通过 RESTful API 路由（`app/api/...`）暴露，为第二阶段 React Native 做准备。
- **组件分离**：默认使用 Server Components；仅在需要交互性时使用 Client Components（`"use client"`）。
- **表单验证**：所有数据验证使用 `zod` + `react-hook-form`。
- **数据库访问**：所有查询通过 Prisma Client（`lib/prisma.ts`）。除复杂仪表盘聚合外不使用原始 SQL。
- **TypeScript 严格模式**：禁止使用 `any` 类型。

---

## 1. 数据库设计

三张表，关系如下：

```
Campaign (1) ──< Driver (N) ──< Vehicle (N)
```

### Campaign（活动）

| 字段       | 类型     | 说明                          |
|------------|----------|-------------------------------|
| id         | Int      | 主键，自增                    |
| name       | String   | 如 "Facebook Q1 2026"         |
| source     | String   | "facebook"、"google"、"referral" |
| createdAt  | DateTime | 默认值：now()                 |

### Driver（司机）

| 字段           | 类型     | 说明                           |
|----------------|----------|--------------------------------|
| id             | Int      | 主键，自增                     |
| fullName       | String   | 最多 200 字符                  |
| email          | String   | 最多 255 字符                  |
| phone          | String   | 最多 30 字符                   |
| licenseNumber  | String   | 最多 50 字符                   |
| licenseState   | String   | 最多 50 字符                   |
| campaignId     | Int      | 外键 → Campaign.id             |
| createdAt      | DateTime | 默认值：now()                  |

**约束**：
- `@@unique([email, campaignId])` — 防止同一活动中重复注册。
- `@@index([campaignId])` — 优化仪表盘基于活动的聚合查询性能。

### Vehicle（车辆）

| 字段             | 类型     | 说明                     |
|------------------|----------|--------------------------|
| id               | Int      | 主键，自增               |
| driverId         | Int      | 外键 → Driver.id，级联删除 |
| make             | String   | 最多 50 字符             |

**索引**：`@@index([driverId])` — 优化司机→车辆 JOIN 和已完成注册查询。

| model            | String   | 最多 50 字符             |
| year             | Int      | 1900–当前年份 + 1        |
| insurancePolicy  | String   | 最多 100 字符            |
| insuranceExpiry  | DateTime | 必须是未来日期            |
| createdAt        | DateTime | 默认值：now()            |

**关键设计决策**：
- `Driver` 行本身即代表一次注册，无需单独的 `Signup` 表。
- "完成注册" = 司机拥有至少 1 辆 `insuranceExpiry > now()` 的车辆。
- 活动通过 `prisma/seed.ts` 预置 3 条示例数据，无管理界面。
- **性能索引**：Driver 表 `@@index([campaignId])` 和 Vehicle 表 `@@index([driverId])` 以零成本优化仪表盘聚合查询。

---

## 2. 项目结构

```
prisma/
  schema.prisma
  seed.ts
src/
  lib/
    prisma.ts                          # 单例 PrismaClient
    validators/
      driver.ts                        # 注册表单 Zod 校验
      vehicle.ts                       # 车辆注册 Zod 校验
      campaign.ts                      # 查询参数 Zod 校验
    campaign-queries.ts                # 可复用的聚合查询逻辑
  app/
    layout.tsx                         # 根布局（Server Component）
    page.tsx                           # 重定向到 /dashboard
    globals.css
    api/
      drivers/route.ts                 # POST /api/drivers
      vehicles/route.ts                # POST /api/vehicles
      campaigns/route.ts               # GET /api/campaigns
    signup/
      page.tsx                         # Server Component：读取 ?ref=
      _components/SignUpForm.tsx       # Client Component
    vehicle-registration/
      page.tsx                         # Server Component：读取 ?driverId=
      _components/VehicleRegistrationForm.tsx  # Client Component
    dashboard/
      page.tsx                         # Server Component：获取统计数据
      _components/
        CampaignTable.tsx              # Client Component
        DateRangeFilter.tsx            # Client Component
        SignupChart.tsx                # Client Component
tests/
  setup.ts
  unit/
    validators.test.ts
    api-drivers.test.ts
    api-vehicles.test.ts
    api-campaigns.test.ts
  integration/
    signup-flow.test.ts
    dashboard.test.ts
SETUP.md
DECISIONS.md
PROMPTS.md
```

---

## 3. API 路由设计

### `POST /api/drivers`

创建司机（注册）。

- **请求体**：`{ fullName, email, phone, licenseNumber, licenseState, campaignId }`
- **验证**：Zod schema（`createDriverSchema`）
- **响应**：
  - `201` — 创建成功，返回 `{ id, ...driver }`
  - `404` — 活动不存在
  - `409` — 重复邮箱 + 活动ID
  - `422` — 验证失败

### `POST /api/vehicles`

为司机注册车辆。

- **请求体**：`{ driverId, make, model, year, insurancePolicy, insuranceExpiry }`
- **验证**：Zod schema（`createVehicleSchema`）
- **响应**：
  - `201` — 创建成功
  - `404` — 司机不存在
  - `422` — 验证失败

### `GET /api/campaigns?startDate=...&endDate=...`

获取活动分析数据。

- **查询参数**：可选 `startDate` 和 `endDate`（ISO 日期字符串，`startDate <= endDate`）
- **响应**：活动对象数组：
  ```json
  {
    "id": 1,
    "name": "Facebook Q1",
    "source": "facebook",
    "totalSignups": 42,
    "completedSignups": 28,
    "conversionRate": 0.667,
    "signupsOverTime": [
      { "date": "2026-04-01", "count": 5 },
      { "date": "2026-04-02", "count": 3 }
    ]
  }
  ```
- **完成注册**：司机拥有至少 1 辆 `insuranceExpiry > now()` 的车辆。
- **按时间分组**：使用 `$queryRaw` + SQLite `strftime('%Y-%m-%d', createdAt)` 进行日期分组（符合 `.clauderules` 中允许原始 SQL 的条件）。
- **仪表盘例外**：仪表盘 Server Component 可直接调用 `getCampaignsWithStats()`。API 路由和页面共享同一查询逻辑。
- **第二阶段性能说明**：在高并发场景下，应将实时聚合替换为 `CampaignDailySnapshot` 表，由后台 cron 作业每日填充。仪表盘读取预计算快照而非实时查询。MVP 阶段使用实时查询 + 索引即可满足需求。

---

## 4. 组件架构

### 注册页面（`/signup?ref=<campaignId>`）

- **`signup/page.tsx`**（Server）：从 searchParams 读取 `?ref=`，验证活动存在，将 `campaignId` 传递给客户端表单。活动无效时显示错误。
- **`signup/_components/SignUpForm.tsx`**（Client）：`react-hook-form` + `@hookform/resolvers/zod`。字段：fullName、email、phone、licenseNumber、licenseState。隐藏 `campaignId`。成功后 → 重定向到 `/vehicle-registration?driverId=<id>`。
- **移动端优先**：单列布局，大触摸区域，全宽输入框。

### 车辆注册页面（`/vehicle-registration?driverId=<id>`）

- **`vehicle-registration/page.tsx`**（Server）：从 searchParams 读取 `?driverId=`。验证司机存在。缺失或无效时重定向到 `/signup`。
- **`vehicle-registration/_components/VehicleRegistrationForm.tsx`**（Client）：`useFieldArray` 支持多辆车。每辆车：make、model、year、insurancePolicy、insuranceExpiry。"添加另一辆车"按钮。成功后 → 重定向到 `/dashboard`。

### 仪表盘页面（`/dashboard`）

- **`dashboard/page.tsx`**（Server）：通过 `getCampaignsWithStats()` 从 Prisma 获取活动统计。从 searchParams 读取可选日期范围。
- **`dashboard/_components/CampaignTable.tsx`**（Client）：shadcn `Table`。列：活动名称、来源、总注册、已完成、转化率。客户端排序。
- **`dashboard/_components/DateRangeFilter.tsx`**（Client）：shadcn `Popover` + `Calendar`。选择后 → `router.push` 带查询参数 → 服务端重新渲染。
- **`dashboard/_components/SignupChart.tsx`**（Client）：Recharts `BarChart`，按天显示注册量。

---

## 5. 实施阶段

### 阶段 1：项目脚手架（约 30 分钟）

1. 初始化 Next.js：`pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias`
2. 初始化 shadcn/ui：`pnpm dlx shadcn@latest init`（New York 风格，Zinc 配色，CSS 变量）
3. 安装依赖：
   ```bash
   pnpm add @prisma/client zod react-hook-form @hookform/resolvers date-fns recharts
   pnpm add -D prisma vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event tsx
   ```
4. 初始化 Prisma：`pnpm prisma init --datasource-provider sqlite`
5. 编写 `prisma/schema.prisma`，包含 Campaign、Driver、Vehicle 三个模型
6. 运行 `pnpm prisma migrate dev --name init`
7. 创建 `prisma/seed.ts`，预置 3 条示例活动。在 `package.json` 添加 `"prisma": { "seed": "npx tsx prisma/seed.ts" }`
8. 创建 `src/lib/prisma.ts`（单例模式）

**提交**："Scaffold Next.js project with Prisma, shadcn/ui, and core dependencies"

### 阶段 2：Zod 验证器 + API 路由（约 60 分钟）

1. 创建 `src/lib/validators/driver.ts` — `createDriverSchema`
2. 创建 `src/lib/validators/vehicle.ts` — `createVehicleSchema`
3. 创建 `src/lib/validators/campaign.ts` — `campaignQuerySchema`
4. 创建 `src/app/api/drivers/route.ts` — POST 处理器
5. 创建 `src/app/api/vehicles/route.ts` — POST 处理器
6. 创建 `src/lib/campaign-queries.ts` — `getCampaignsWithStats()` 聚合逻辑
7. 创建 `src/app/api/campaigns/route.ts` — GET 处理器

**提交**："Add Zod validators and RESTful API routes for drivers, vehicles, and campaigns"

### 阶段 3：注册表单 UI（约 60 分钟）

1. 安装 shadcn 组件：`pnpm dlx shadcn@latest add button input label card form toast`
2. 创建 `src/app/signup/page.tsx`（Server Component）
3. 创建 `src/app/signup/_components/SignUpForm.tsx`（Client Component）
4. 移动端优先样式（全宽、堆叠布局、适当间距）
5. 更新根布局，添加移动端 viewport 和基础样式

**提交**："Implement driver sign-up form with mobile-first design"

### 阶段 4：车辆注册 UI（约 45 分钟）

1. 创建 `src/app/vehicle-registration/page.tsx`（Server Component）
2. 创建 `src/app/vehicle-registration/_components/VehicleRegistrationForm.tsx`（Client Component，使用 `useFieldArray`）
3. 部分失败时使用 toast 提示

**提交**："Implement vehicle registration with multi-vehicle support"

### 阶段 5：活动仪表盘 UI（约 60 分钟）

1. 安装 shadcn 组件：`pnpm dlx shadcn@latest add table popover calendar badge separator`
2. 创建 `src/app/dashboard/page.tsx`（Server Component）
3. 创建 `src/app/dashboard/_components/CampaignTable.tsx`（Client Component）
4. 创建 `src/app/dashboard/_components/DateRangeFilter.tsx`（Client Component）
5. 创建 `src/app/dashboard/_components/SignupChart.tsx`（Client Component）
6. 更新 `src/app/page.tsx` 重定向到 `/dashboard`

**提交**："Implement campaign dashboard with date filtering and sign-up charts"

### 阶段 6：测试（约 60–90 分钟）

1. 配置 Vitest：`vitest.config.ts`，包含 `@vitejs/plugin-react`、`jsdom`、路径别名
2. 创建 `tests/setup.ts`，扩展 `@testing-library/jest-dom`
3. 编写单元测试：
   - `tests/unit/validators.test.ts` — Zod schema 边界情况
   - `tests/unit/api-drivers.test.ts` — Mock Prisma，测试 201/404/409/422
   - `tests/unit/api-vehicles.test.ts` — Mock Prisma，测试 201/404/422
   - `tests/unit/api-campaigns.test.ts` — Mock Prisma，测试响应结构和日期过滤
4. 编写集成测试（真实 SQLite）：
   - `tests/integration/signup-flow.test.ts` — 完整注册 → 车辆 → 验证统计
   - `tests/integration/dashboard.test.ts` — 预置数据 → 验证聚合正确性
5. 在 `package.json` 添加 `"test": "vitest run"` 和 `"test:watch": "vitest"`

**提交**："Add unit and integration tests for validators, API routes, and data flows"

### 阶段 7：文档（约 30 分钟）

1. 创建 `SETUP.md` — 单命令启动说明
2. 创建 `DECISIONS.md` — 架构决策和权衡
3. 创建 `PROMPTS.md` — 使用的 AI 提示词和响应
4. 运行完整测试：`pnpm test`
5. 手动冒烟测试：注册 → 车辆 → 仪表盘

**提交**："Add documentation and finalize MVP"

---

## 6. 测试策略

### 单元测试（快速，Mock Prisma）

| 测试文件 | 测试内容 | 关键断言 |
|----------|----------|----------|
| `validators.test.ts` | Zod schema 拒绝无效数据 | 缺失字段、无效邮箱、手机号过短、年份超范围、保险已过期、startDate > endDate |
| `api-drivers.test.ts` | POST /api/drivers | 201 成功、409 重复、404 活动不存在、422 验证失败 |
| `api-vehicles.test.ts` | POST /api/vehicles | 201 成功、404 司机不存在、422 验证失败 |
| `api-campaigns.test.ts` | GET /api/campaigns | 响应结构正确、日期过滤生效、转化率计算正确 |

### 集成测试（真实 SQLite）

| 测试文件 | 测试内容 | 关键断言 |
|----------|----------|----------|
| `signup-flow.test.ts` | 完整注册 → 车辆流程 | 司机创建时关联 campaignId、车辆关联到司机、重复返回 409 |
| `dashboard.test.ts` | 活动聚合逻辑 | 总数匹配、已完成仅计有效保险、转化率正确 |

### 方法

- **单元测试**：使用 `vi.mock('@/lib/prisma')` mock Prisma 客户端。快速，无数据库依赖。
- **集成测试**：通过 `DATABASE_URL` 环境变量使用测试专用 SQLite 文件。测试前运行迁移，每个测试后用 `deleteMany()` 清理。

---

## 7. 验证清单

- [ ] `pnpm install` 成功
- [ ] `pnpm prisma migrate dev` 正常运行
- [ ] `pnpm prisma db seed` 创建 n 条活动，填充司机数据
- [ ] `pnpm dev` 在 `http://localhost:3000` 正常启动
- [ ] `pnpm test` 所有测试通过（零失败）
- [ ] `/signup?ref=1` 渲染注册表单并显示活动信息
- [ ] 提交表单创建司机记录
- [ ] 注册后成功重定向到 `/vehicle-registration`
- [ ] 添加车辆创建关联到司机的车辆记录
- [ ] `/dashboard` 显示预置活动及正确统计
- [ ] 日期范围过滤器正确筛选数据
- [ ] 注册趋势图表正常渲染
- [ ] 代码库中无 `any` 类型
- [ ] 移动端视口正确渲染注册表单
- [ ] `SETUP.md`、`DECISIONS.md`、`PROMPTS.md` 存在且完整

---

## 8. 风险区域

| 风险 | 缓解措施 |
|------|----------|
| `signupsOverTime` 需要 Prisma 在 SQLite 上不原生支持的日期分组 | 使用 `$queryRaw` + SQLite `strftime` — 符合规则中允许原始 SQL 的条件 |
| 仪表盘实时聚合在高并发下性能不足（第二阶段） | 第一阶段：在 `campaignId` 和 `driverId` 上加 `@@index`。第二阶段：替换为 `CampaignDailySnapshot` 表 + cron 作业 |
| shadcn 日期范围选择器较复杂 | 使用 shadcn 注册表中的 `date-picker-with-range` 模式 |
| Vitest mock Prisma 可能较棘手 | 使用 `vi.mock('@/lib/prisma')` 模式，仔细测试 mock 设置 |
| 时间预算超支 | 仪表盘图表优先级最低。如时间不足，先交付仅含表格的版本，在 DECISIONS.md 中记录权衡 |
