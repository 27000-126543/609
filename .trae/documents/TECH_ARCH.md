## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层"
        A["React + TypeScript"]
        B["React Router 路由"]
        C["Zustand 状态管理"]
        D["TailwindCSS 样式"]
        E["Lucide React 图标"]
    end

    subgraph "后端层"
        F["Express.js API 服务"]
        G["认证中间件"]
        H["权限校验中间件"]
        I["数据验证中间件"]
        J["定时任务服务"]
    end

    subgraph "数据层"
        K["SQLite 数据库"]
        L["用户表"]
        M["课程表"]
        N["报名表"]
        O["课件表"]
        P["作业表"]
        Q["成绩表"]
        R["通知表"]
    end

    A -->|HTTP 请求| F
    F -->|读写数据| K
    J -->|自动发送提醒| F
    F -->|推送通知| A
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript + Vite
- **状态管理**：Zustand
- **路由管理**：React Router DOM@6
- **UI 框架**：TailwindCSS@3
- **图标库**：Lucide React
- **后端框架**：Express@4 + TypeScript
- **数据库**：SQLite3 + better-sqlite3
- **接口风格**：RESTful API
- **认证方式**：基于 Session 的会话管理
- **初始化工具**：vite-init

## 3. 路由定义

| 路由路径 | 页面名称 | 访问权限 |
|---------|----------|----------|
| `/login` | 登录页 | 公开 |
| `/admin` | 管理员首页 | 管理员 |
| `/admin/courses` | 课程管理 | 管理员 |
| `/admin/instructors` | 讲师管理 | 管理员 |
| `/admin/students` | 学员管理 | 管理员 |
| `/instructor` | 讲师首页 | 讲师 |
| `/instructor/courses` | 我的课程 | 讲师 |
| `/instructor/courseware` | 课件管理 | 讲师 |
| `/instructor/assignments` | 作业管理 | 讲师 |
| `/student` | 学员首页 | 学员 |
| `/student/courses` | 课程浏览 | 学员 |
| `/student/my-courses` | 我的课程 | 学员 |
| `/student/progress` | 学习进度 | 学员 |
| `/notifications` | 通知中心 | 所有登录用户 |

## 4. API 接口定义

### 4.1 认证接口

```typescript
// 登录
POST /api/auth/login
Request: { username: string; password: string; role: 'admin' | 'instructor' | 'student' }
Response: { success: boolean; user: User; token: string }

// 登出
POST /api/auth/logout
Response: { success: boolean }

// 获取当前用户
GET /api/auth/me
Response: { user: User | null }
```

### 4.2 用户管理接口

```typescript
// 获取用户列表
GET /api/users?role=admin|instructor|student
Response: { users: User[] }

// 创建用户
POST /api/users
Request: { username: string; password: string; name: string; role: string; email?: string }
Response: { success: boolean; user: User }

// 更新用户
PUT /api/users/:id
Request: { name?: string; email?: string; password?: string }
Response: { success: boolean; user: User }

// 删除用户
DELETE /api/users/:id
Response: { success: boolean }
```

### 4.3 课程管理接口

```typescript
// 获取课程列表
GET /api/courses?status=draft|published|completed
Response: { courses: Course[] }

// 获取课程详情
GET /api/courses/:id
Response: { course: Course; instructor: User; enrollments: Enrollment[] }

// 创建课程
POST /api/courses
Request: {
  title: string;
  description: string;
  instructorId: number;
  startDate: string;
  endDate: string;
  enrollmentDeadline: string;
  maxStudents: number;
}
Response: { success: boolean; course: Course }

// 更新课程
PUT /api/courses/:id
Request: Partial<Course>
Response: { success: boolean; course: Course }

// 发布课程
POST /api/courses/:id/publish
Response: { success: boolean }

// 删除课程
DELETE /api/courses/:id
Response: { success: boolean }
```

### 4.4 报名管理接口

```typescript
// 获取报名列表
GET /api/enrollments?courseId=&studentId=&status=
Response: { enrollments: Enrollment[] }

// 学员报名
POST /api/enrollments
Request: { courseId: number; studentId: number }
Response: { success: boolean; enrollment: Enrollment }

// 更新报名状态
PUT /api/enrollments/:id
Request: { status: 'pending' | 'approved' | 'rejected' | 'completed' }
Response: { success: boolean; enrollment: Enrollment }

// 取消报名
DELETE /api/enrollments/:id
Response: { success: boolean }
```

### 4.5 课件管理接口

```typescript
// 获取课件列表
GET /api/courseware?courseId=
Response: { courseware: Courseware[] }

// 上传课件
POST /api/courseware
Request: FormData { courseId, file, title, description }
Response: { success: boolean; courseware: Courseware }

// 删除课件
DELETE /api/courseware/:id
Response: { success: boolean }
```

### 4.6 作业管理接口

```typescript
// 获取作业列表
GET /api/assignments?courseId=&studentId=
Response: { assignments: Assignment[] }

// 布置作业
POST /api/assignments
Request: { courseId: number; title: string; description: string; deadline: string }
Response: { success: boolean; assignment: Assignment }

// 提交作业
POST /api/assignments/:id/submit
Request: { studentId: number; content: string; attachment?: File }
Response: { success: boolean; submission: AssignmentSubmission }

// 批阅作业
POST /api/assignments/:id/grade
Request: { submissionId: number; score: number; feedback?: string }
Response: { success: boolean; submission: AssignmentSubmission }
```

### 4.7 成绩管理接口

```typescript
// 获取成绩列表
GET /api/grades?courseId=&studentId=
Response: { grades: Grade[] }

// 录入成绩
POST /api/grades
Request: { courseId: number; studentId: number; score: number; comment?: string }
Response: { success: boolean; grade: Grade }

// 更新成绩
PUT /api/grades/:id
Request: { score: number; comment?: string }
Response: { success: boolean; grade: Grade }
```

### 4.8 通知接口

```typescript
// 获取通知列表
GET /api/notifications?userId=&read=
Response: { notifications: Notification[] }

// 标记已读
PUT /api/notifications/:id/read
Response: { success: boolean }

// 标记全部已读
PUT /api/notifications/read-all
Response: { success: boolean }
```

## 5. 数据模型

### 5.1 ER 图

```mermaid
erDiagram
    USER ||--o{ COURSE : "teaches"
    USER ||--o{ ENROLLMENT : "enrolls"
    USER ||--o{ GRADE : "receives"
    USER ||--o{ NOTIFICATION : "receives"
    COURSE ||--o{ ENROLLMENT : "has"
    COURSE ||--o{ COURSEWARE : "contains"
    COURSE ||--o{ ASSIGNMENT : "has"
    COURSE ||--o{ GRADE : "produces"
    ASSIGNMENT ||--o{ ASSIGNMENT_SUBMISSION : "has"
    USER ||--o{ ASSIGNMENT_SUBMISSION : "submits"
    ASSIGNMENT_SUBMISSION ||--o| GRADE : "relates"

    USER {
        int id PK
        string username UK
        string password_hash
        string name
        string role
        string email
        datetime created_at
    }

    COURSE {
        int id PK
        string title
        text description
        int instructor_id FK
        date start_date
        date end_date
        date enrollment_deadline
        int max_students
        string status
        datetime created_at
    }

    ENROLLMENT {
        int id PK
        int course_id FK
        int student_id FK
        string status
        datetime enrolled_at
    }

    COURSEWARE {
        int id PK
        int course_id FK
        string title
        text description
        string file_path
        string file_type
        int file_size
        datetime created_at
    }

    ASSIGNMENT {
        int id PK
        int course_id FK
        string title
        text description
        datetime deadline
        datetime created_at
    }

    ASSIGNMENT_SUBMISSION {
        int id PK
        int assignment_id FK
        int student_id FK
        text content
        string attachment_path
        int score
        text feedback
        datetime submitted_at
        datetime graded_at
    }

    GRADE {
        int id PK
        int course_id FK
        int student_id FK
        int submission_id FK
        int score
        text comment
        datetime created_at
        datetime updated_at
    }

    NOTIFICATION {
        int id PK
        int user_id FK
        string type
        string title
        text content
        string related_type
        int related_id
        boolean is_read
        datetime created_at
    }
```

### 5.2 数据校验规则

1. **成绩分数校验**：score 必须在 0-100 之间
2. **重复提交拦截**：同一学生同一课程只能有一条成绩记录
3. **报名截止校验**：报名日期必须早于 enrollment_deadline
4. **日期逻辑校验**：end_date 必须晚于 start_date
5. **用户名唯一性**：username 在系统中唯一
6. **邮箱格式校验**：email 必须符合邮箱格式

## 6. 项目目录结构

```
project/
├── api/                      # 后端代码
│   ├── src/
│   │   ├── controllers/      # 控制器
│   │   ├── middleware/       # 中间件
│   │   ├── models/           # 数据模型
│   │   ├── routes/           # 路由定义
│   │   ├── services/         # 业务逻辑
│   │   ├── utils/            # 工具函数
│   │   └── index.ts          # 入口文件
│   └── data/                 # 数据库文件
├── src/                      # 前端代码
│   ├── components/           # 公共组件
│   ├── hooks/                # 自定义 Hooks
│   ├── pages/                # 页面组件
│   ├── store/                # Zustand 状态
│   ├── types/                # TypeScript 类型
│   ├── utils/                # 工具函数
│   ├── api/                  # API 调用
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── shared/                   # 共享类型定义
├── migrations/               # 数据库迁移
│   └── 001_init.sql
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```
