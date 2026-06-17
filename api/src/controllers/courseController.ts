import { Request, Response } from 'express';
import { dbService } from '../models/Database.js';
import { validateRequired, validateDates } from '../utils/validation.js';
import type { Course, CourseWithDetails, CourseStatus, ApiResponse, User } from '../../../shared/types.js';

export const getCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { status } = req.query;

    let courses = data.courses;

    if (status && typeof status === 'string') {
      const validStatuses: CourseStatus[] = ['draft', 'published', 'completed'];
      if (!validStatuses.includes(status as CourseStatus)) {
        res.status(400).json({ success: false, error: '无效的状态类型' } as ApiResponse);
        return;
      }
      courses = courses.filter(c => c.status === status);
    }

    const coursesWithDetails: CourseWithDetails[] = courses.map(course => {
      const instructor = data.users.find(u => u.id === course.instructorId);
      const enrollments = data.enrollments.filter(e => e.courseId === course.id);

      return {
        ...course,
        instructor,
        enrollments,
        enrollmentsCount: enrollments.length,
      };
    });

    res.json({
      success: true,
      data: coursesWithDetails,
    } as ApiResponse<CourseWithDetails[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取课程列表失败' } as ApiResponse);
  }
};

export const getCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    const courseId = parseInt(id, 10);
    if (Number.isNaN(courseId)) {
      res.status(400).json({ success: false, error: '无效的课程ID' } as ApiResponse);
      return;
    }

    const course = data.courses.find(c => c.id === courseId);
    if (!course) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    const instructor = data.users.find(u => u.id === course.instructorId);
    const enrollments = data.enrollments.filter(e => e.courseId === courseId);

    const courseWithDetails: CourseWithDetails = {
      ...course,
      instructor,
      enrollments,
      enrollmentsCount: enrollments.length,
    };

    res.json({
      success: true,
      data: courseWithDetails,
    } as ApiResponse<CourseWithDetails>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取课程详情失败' } as ApiResponse);
  }
};

export const createCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { title, description, instructorId, startDate, endDate, enrollmentDeadline, maxStudents } = req.body as Partial<Course>;

    const validation = validateRequired(
      { title, description, instructorId, startDate, endDate, enrollmentDeadline, maxStudents },
      ['title', 'description', 'instructorId', 'startDate', 'endDate', 'enrollmentDeadline', 'maxStudents']
    );
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const dateValidation = validateDates(startDate as string, endDate as string, enrollmentDeadline as string);
    if (!dateValidation.valid) {
      res.status(400).json({ success: false, error: dateValidation.error } as ApiResponse);
      return;
    }

    const instructor = data.users.find(u => u.id === instructorId && u.role === 'instructor');
    if (!instructor) {
      res.status(400).json({ success: false, error: '无效的讲师ID' } as ApiResponse);
      return;
    }

    const newCourse: Course = {
      id: dbService.getNextId(data.courses),
      title: title as string,
      description: description as string,
      instructorId: instructorId as number,
      startDate: startDate as string,
      endDate: endDate as string,
      enrollmentDeadline: enrollmentDeadline as string,
      maxStudents: maxStudents as number,
      status: 'draft',
      createdAt: new Date().toISOString(),
    };

    data.courses.push(newCourse);
    await dbService.save();

    res.status(201).json({
      success: true,
      data: newCourse,
      message: '课程创建成功',
    } as ApiResponse<Course>);
  } catch (error) {
    res.status(500).json({ success: false, error: '创建课程失败' } as ApiResponse);
  }
};

export const updateCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;
    const { title, description, instructorId, startDate, endDate, enrollmentDeadline, maxStudents } = req.body as Partial<Course>;

    const courseId = parseInt(id, 10);
    if (Number.isNaN(courseId)) {
      res.status(400).json({ success: false, error: '无效的课程ID' } as ApiResponse);
      return;
    }

    const courseIndex = data.courses.findIndex(c => c.id === courseId);
    if (courseIndex === -1) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    if (startDate || endDate || enrollmentDeadline) {
      const currentCourse = data.courses[courseIndex];
      const dateValidation = validateDates(
        startDate || currentCourse.startDate,
        endDate || currentCourse.endDate,
        enrollmentDeadline || currentCourse.enrollmentDeadline
      );
      if (!dateValidation.valid) {
        res.status(400).json({ success: false, error: dateValidation.error } as ApiResponse);
        return;
      }
    }

    if (instructorId) {
      const instructor = data.users.find(u => u.id === instructorId && u.role === 'instructor');
      if (!instructor) {
        res.status(400).json({ success: false, error: '无效的讲师ID' } as ApiResponse);
        return;
      }
    }

    const updatedCourse: Course = { ...data.courses[courseIndex] };

    if (title) updatedCourse.title = title;
    if (description) updatedCourse.description = description;
    if (instructorId) updatedCourse.instructorId = instructorId;
    if (startDate) updatedCourse.startDate = startDate;
    if (endDate) updatedCourse.endDate = endDate;
    if (enrollmentDeadline) updatedCourse.enrollmentDeadline = enrollmentDeadline;
    if (maxStudents !== undefined) updatedCourse.maxStudents = maxStudents;

    data.courses[courseIndex] = updatedCourse;
    await dbService.save();

    res.json({
      success: true,
      data: updatedCourse,
      message: '课程更新成功',
    } as ApiResponse<Course>);
  } catch (error) {
    res.status(500).json({ success: false, error: '更新课程失败' } as ApiResponse);
  }
};

export const publishCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    const courseId = parseInt(id, 10);
    if (Number.isNaN(courseId)) {
      res.status(400).json({ success: false, error: '无效的课程ID' } as ApiResponse);
      return;
    }

    const courseIndex = data.courses.findIndex(c => c.id === courseId);
    if (courseIndex === -1) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    const course = data.courses[courseIndex];
    if (course.status === 'published') {
      res.status(400).json({ success: false, error: '课程已发布' } as ApiResponse);
      return;
    }

    course.status = 'published';
    data.courses[courseIndex] = course;
    await dbService.save();

    res.json({
      success: true,
      data: course,
      message: '课程发布成功',
    } as ApiResponse<Course>);
  } catch (error) {
    res.status(500).json({ success: false, error: '发布课程失败' } as ApiResponse);
  }
};

export const deleteCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    const courseId = parseInt(id, 10);
    if (Number.isNaN(courseId)) {
      res.status(400).json({ success: false, error: '无效的课程ID' } as ApiResponse);
      return;
    }

    const courseIndex = data.courses.findIndex(c => c.id === courseId);
    if (courseIndex === -1) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    const enrollments = data.enrollments.filter(e => e.courseId === courseId);
    if (enrollments.length > 0) {
      res.status(400).json({ success: false, error: '该课程已有学员报名，无法删除' } as ApiResponse);
      return;
    }

    const courseware = data.courseware.filter(c => c.courseId === courseId);
    data.courseware = data.courseware.filter(c => c.courseId !== courseId);

    const assignments = data.assignments.filter(a => a.courseId === courseId);
    for (const assignment of assignments) {
      data.submissions = data.submissions.filter(s => s.assignmentId !== assignment.id);
    }
    data.assignments = data.assignments.filter(a => a.courseId !== courseId);

    data.grades = data.grades.filter(g => g.courseId !== courseId);

    data.notifications = data.notifications.filter(
      n => !(n.relatedType === 'course' && n.relatedId === courseId)
    );

    data.courses.splice(courseIndex, 1);
    await dbService.save();

    res.json({
      success: true,
      message: '课程删除成功',
    } as ApiResponse);
  } catch (error) {
    res.status(500).json({ success: false, error: '删除课程失败' } as ApiResponse);
  }
};
