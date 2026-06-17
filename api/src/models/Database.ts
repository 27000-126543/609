import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import type { Database, UserWithPassword, Course, Enrollment, Courseware, Assignment, AssignmentSubmission, Grade, Notification } from '../../../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultData: Database = {
  users: [],
  courses: [],
  enrollments: [],
  courseware: [],
  assignments: [],
  submissions: [],
  grades: [],
  notifications: [],
};

const dbPath = path.join(__dirname, '../../data', 'db.json');

class DatabaseService {
  private db: Low<Database>;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    const adapter = new JSONFile<Database>(dbPath);
    this.db = new Low(adapter, defaultData);
    await this.db.read();

    if (this.db.data.users.length === 0) {
      await this.seedData();
    }

    this.initialized = true;
  }

  private async seedData(): Promise<void> {
    const hashPassword = (password: string): string => bcrypt.hashSync(password, 10);

    const users: UserWithPassword[] = [
      {
        id: 1,
        username: 'admin',
        passwordHash: hashPassword('admin123'),
        name: '系统管理员',
        role: 'admin',
        email: 'admin@company.com',
        createdAt: new Date().toISOString(),
      },
      {
        id: 2,
        username: 'teacher1',
        passwordHash: hashPassword('teacher123'),
        name: '张教授',
        role: 'instructor',
        email: 'zhang@company.com',
        createdAt: new Date().toISOString(),
      },
      {
        id: 3,
        username: 'teacher2',
        passwordHash: hashPassword('teacher123'),
        name: '李讲师',
        role: 'instructor',
        email: 'li@company.com',
        createdAt: new Date().toISOString(),
      },
      {
        id: 4,
        username: 'student1',
        passwordHash: hashPassword('student123'),
        name: '王小明',
        role: 'student',
        email: 'wang@company.com',
        createdAt: new Date().toISOString(),
      },
      {
        id: 5,
        username: 'student2',
        passwordHash: hashPassword('student123'),
        name: '李小红',
        role: 'student',
        email: 'lihong@company.com',
        createdAt: new Date().toISOString(),
      },
      {
        id: 6,
        username: 'student3',
        passwordHash: hashPassword('student123'),
        name: '赵小刚',
        role: 'student',
        email: 'zhao@company.com',
        createdAt: new Date().toISOString(),
      },
    ];

    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    const twoMonths = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const yesterday = new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000);

    const courses: Course[] = [
      {
        id: 1,
        title: 'TypeScript 高级编程',
        description: '深入学习 TypeScript 的高级特性，包括泛型、装饰器、类型体操等核心概念，提升代码质量和开发效率。',
        instructorId: 2,
        startDate: nextWeek.toISOString().split('T')[0],
        endDate: nextMonth.toISOString().split('T')[0],
        enrollmentDeadline: yesterday.toISOString().split('T')[0],
        maxStudents: 30,
        status: 'published',
        createdAt: lastWeek.toISOString(),
      },
      {
        id: 2,
        title: 'React 18 新特性实战',
        description: '全面掌握 React 18 的并发特性、Suspense、自动批处理等新功能，构建高性能前端应用。',
        instructorId: 2,
        startDate: nextWeek.toISOString().split('T')[0],
        endDate: twoMonths.toISOString().split('T')[0],
        enrollmentDeadline: nextWeek.toISOString().split('T')[0],
        maxStudents: 25,
        status: 'published',
        createdAt: lastWeek.toISOString(),
      },
      {
        id: 3,
        title: 'Node.js 微服务架构',
        description: '学习如何使用 Node.js 构建可扩展的微服务架构，包括服务发现、负载均衡、容错处理等。',
        instructorId: 3,
        startDate: nextMonth.toISOString().split('T')[0],
        endDate: twoMonths.toISOString().split('T')[0],
        enrollmentDeadline: nextMonth.toISOString().split('T')[0],
        maxStudents: 20,
        status: 'published',
        createdAt: new Date().toISOString(),
      },
      {
        id: 4,
        title: '企业级数据库设计',
        description: '掌握关系型数据库设计原则、索引优化、查询调优，设计高性能的企业级数据存储方案。',
        instructorId: 3,
        startDate: lastWeek.toISOString().split('T')[0],
        endDate: yesterday.toISOString().split('T')[0],
        enrollmentDeadline: lastWeek.toISOString().split('T')[0],
        maxStudents: 30,
        status: 'completed',
        createdAt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    const enrollments: Enrollment[] = [
      { id: 1, courseId: 1, studentId: 4, status: 'approved', enrolledAt: lastWeek.toISOString() },
      { id: 2, courseId: 1, studentId: 5, status: 'approved', enrolledAt: lastWeek.toISOString() },
      { id: 3, courseId: 2, studentId: 4, status: 'approved', enrolledAt: new Date().toISOString() },
      { id: 4, courseId: 4, studentId: 4, status: 'completed', enrolledAt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 5, courseId: 4, studentId: 5, status: 'completed', enrolledAt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 6, courseId: 4, studentId: 6, status: 'completed', enrolledAt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString() },
    ];

    const courseware: Courseware[] = [
      {
        id: 1,
        courseId: 1,
        title: '第一章：TypeScript 基础回顾',
        description: '回顾 TypeScript 基础语法和类型系统',
        filePath: '/files/ts-ch1.pdf',
        fileType: 'application/pdf',
        fileSize: 1024000,
        createdAt: lastWeek.toISOString(),
      },
      {
        id: 2,
        courseId: 1,
        title: '第二章：泛型编程',
        description: '深入理解泛型的原理和应用',
        filePath: '/files/ts-ch2.pdf',
        fileType: 'application/pdf',
        fileSize: 1536000,
        createdAt: new Date().toISOString(),
      },
      {
        id: 3,
        courseId: 2,
        title: 'React 18 并发特性详解',
        description: '讲解并发模式的核心概念',
        filePath: '/files/react18-ch1.pdf',
        fileType: 'application/pdf',
        fileSize: 2048000,
        createdAt: new Date().toISOString(),
      },
    ];

    const assignments: Assignment[] = [
      {
        id: 1,
        courseId: 1,
        title: '第一周作业：类型体操练习',
        description: '完成 10 道 TypeScript 类型体操题目，提交代码文件',
        deadline: nextWeek.toISOString(),
        createdAt: lastWeek.toISOString(),
      },
      {
        id: 2,
        courseId: 1,
        title: '第二周作业：泛型工具类型实现',
        description: '实现 Partial、Required、Pick 等工具类型',
        deadline: nextMonth.toISOString(),
        createdAt: new Date().toISOString(),
      },
      {
        id: 3,
        courseId: 4,
        title: '期末作业：数据库设计方案',
        description: '设计一个电商系统的数据库架构',
        deadline: yesterday.toISOString(),
        createdAt: new Date(today.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    const submissions: AssignmentSubmission[] = [
      {
        id: 1,
        assignmentId: 1,
        studentId: 4,
        content: '已完成所有 10 道题目，代码见附件',
        score: 95,
        feedback: '完成度很高，类型定义准确，建议多练习条件类型的嵌套使用。',
        submittedAt: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        gradedAt: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 2,
        assignmentId: 1,
        studentId: 5,
        content: '作业已提交',
        submittedAt: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 3,
        assignmentId: 3,
        studentId: 4,
        content: '数据库设计方案已完成，包含 ER 图和 DDL 语句',
        score: 88,
        feedback: '设计思路清晰，表结构合理，索引设计可以进一步优化。',
        submittedAt: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        gradedAt: new Date(today.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 4,
        assignmentId: 3,
        studentId: 5,
        content: '提交数据库设计作业',
        score: 92,
        feedback: '非常优秀的设计，考虑到了很多边界情况。',
        submittedAt: new Date(today.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString(),
        gradedAt: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    const grades: Grade[] = [
      {
        id: 1,
        courseId: 4,
        studentId: 4,
        submissionId: 3,
        score: 88,
        comment: '课程表现优秀，作业完成质量高。',
        createdAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 2,
        courseId: 4,
        studentId: 5,
        submissionId: 4,
        score: 92,
        comment: '学习态度认真，成绩优异。',
        createdAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 3,
        courseId: 4,
        studentId: 6,
        score: 78,
        comment: '基本掌握课程内容，建议多做实践练习。',
        createdAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    const notifications: Notification[] = [
      {
        id: 1,
        userId: 4,
        type: 'course_start',
        title: '课程即将开始',
        content: '您报名的《TypeScript 高级编程》课程将于 3 天后开始，请准时参加。',
        relatedType: 'course',
        relatedId: 1,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 2,
        userId: 4,
        type: 'grade',
        title: '成绩已发布',
        content: '您的《企业级数据库设计》课程成绩已发布，得分：88 分。',
        relatedType: 'grade',
        relatedId: 1,
        isRead: true,
        createdAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 3,
        userId: 4,
        type: 'enrollment',
        title: '报名成功',
        content: '您已成功报名《React 18 新特性实战》课程。',
        relatedType: 'course',
        relatedId: 2,
        isRead: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 4,
        userId: 2,
        type: 'assignment',
        title: '待批阅作业提醒',
        content: '您的课程《TypeScript 高级编程》有 1 份作业待批阅。',
        relatedType: 'assignment',
        relatedId: 1,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ];

    this.db.data = {
      users,
      courses,
      enrollments,
      courseware,
      assignments,
      submissions,
      grades,
      notifications,
    };

    await this.db.write();
  }

  getData(): Database {
    return this.db.data;
  }

  async save(): Promise<void> {
    await this.db.write();
  }

  getNextId<T extends { id: number }>(collection: T[]): number {
    return collection.length > 0 ? Math.max(...collection.map(item => item.id)) + 1 : 1;
  }
}

export const dbService = new DatabaseService();
