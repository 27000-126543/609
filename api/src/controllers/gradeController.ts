import { Request, Response } from 'express';
import { dbService } from '../models/Database.js';
import { notificationService } from '../services/NotificationService.js';
import { validateRequired, validateScore } from '../utils/validation.js';
import type { Grade, GradeWithDetails, ApiResponse, User } from '../../../shared/types.js';

export const getGrades = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { courseId, studentId } = req.query;

    let grades = data.grades;

    if (courseId && typeof courseId === 'string') {
      const cid = parseInt(courseId, 10);
      if (!Number.isNaN(cid)) {
        grades = grades.filter(g => g.courseId === cid);
      }
    }

    if (studentId && typeof studentId === 'string') {
      const sid = parseInt(studentId, 10);
      if (!Number.isNaN(sid)) {
        grades = grades.filter(g => g.studentId === sid);
      }
    }

    const gradesWithDetails: GradeWithDetails[] = grades.map(grade => {
      const course = data.courses.find(c => c.id === grade.courseId);
      const student = data.users.find(u => u.id === grade.studentId);

      return {
        ...grade,
        course,
        student,
      };
    });

    res.json({
      success: true,
      data: gradesWithDetails,
    } as ApiResponse<GradeWithDetails[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取成绩列表失败' } as ApiResponse);
  }
};

export const createGrade = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { courseId, studentId, submissionId, score, comment } = req.body as Partial<Grade>;

    const validation = validateRequired({ courseId, studentId, score }, ['courseId', 'studentId', 'score']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const scoreValidation = validateScore(score as number);
    if (!scoreValidation.valid) {
      res.status(400).json({ success: false, error: scoreValidation.error } as ApiResponse);
      return;
    }

    const course = data.courses.find(c => c.id === courseId);
    if (!course) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    const student = data.users.find(u => u.id === studentId && u.role === 'student');
    if (!student) {
      res.status(400).json({ success: false, error: '无效的学员ID' } as ApiResponse);
      return;
    }

    const existingGrade = data.grades.find(
      g => g.courseId === courseId && g.studentId === studentId
    );
    if (existingGrade) {
      res.status(400).json({ success: false, error: '该学生该课程已有成绩，请勿重复提交' } as ApiResponse);
      return;
    }

    if (submissionId) {
      const submission = data.submissions.find(s => s.id === submissionId);
      if (!submission) {
        res.status(404).json({ success: false, error: '提交记录不存在' } as ApiResponse);
        return;
      }
    }

    const now = new Date().toISOString();
    const newGrade: Grade = {
      id: dbService.getNextId(data.grades),
      courseId: courseId as number,
      studentId: studentId as number,
      submissionId,
      score: score as number,
      comment,
      createdAt: now,
      updatedAt: now,
    };

    data.grades.push(newGrade);
    await dbService.save();

    await notificationService.sendGradeNotification(newGrade, student, course);

    res.status(201).json({
      success: true,
      data: newGrade,
      message: '成绩录入成功',
    } as ApiResponse<Grade>);
  } catch (error) {
    res.status(500).json({ success: false, error: '录入成绩失败' } as ApiResponse);
  }
};

export const updateGrade = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;
    const { score, comment } = req.body as Partial<Grade>;

    const gradeId = parseInt(id, 10);
    if (Number.isNaN(gradeId)) {
      res.status(400).json({ success: false, error: '无效的成绩ID' } as ApiResponse);
      return;
    }

    const gradeIndex = data.grades.findIndex(g => g.id === gradeId);
    if (gradeIndex === -1) {
      res.status(404).json({ success: false, error: '成绩记录不存在' } as ApiResponse);
      return;
    }

    if (score !== undefined) {
      const scoreValidation = validateScore(score);
      if (!scoreValidation.valid) {
        res.status(400).json({ success: false, error: scoreValidation.error } as ApiResponse);
        return;
      }
    }

    const updatedGrade: Grade = { ...data.grades[gradeIndex] };

    if (score !== undefined) updatedGrade.score = score;
    if (comment !== undefined) updatedGrade.comment = comment;
    updatedGrade.updatedAt = new Date().toISOString();

    data.grades[gradeIndex] = updatedGrade;
    await dbService.save();

    const student = data.users.find(u => u.id === updatedGrade.studentId);
    const course = data.courses.find(c => c.id === updatedGrade.courseId);
    if (student && course) {
      await notificationService.sendGradeNotification(updatedGrade, student, course);
    }

    res.json({
      success: true,
      data: updatedGrade,
      message: '成绩更新成功',
    } as ApiResponse<Grade>);
  } catch (error) {
    res.status(500).json({ success: false, error: '更新成绩失败' } as ApiResponse);
  }
};
