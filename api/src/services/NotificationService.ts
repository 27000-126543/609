import { dbService } from '../models/Database.js';
import type { Notification, NotificationType, Course, User, Grade, Enrollment } from '../../../shared/types.js';

class NotificationService {
  async createNotification(
    userId: number,
    type: NotificationType,
    title: string,
    content: string,
    relatedType?: string,
    relatedId?: number
  ): Promise<Notification> {
    await dbService.init();
    const data = dbService.getData();

    const notification: Notification = {
      id: dbService.getNextId(data.notifications),
      userId,
      type,
      title,
      content,
      relatedType,
      relatedId,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    data.notifications.push(notification);
    await dbService.save();

    return notification;
  }

  async sendTrainingStartReminder(course: Course, student: User): Promise<Notification> {
    const title = '课程即将开始';
    const content = `您报名的《${course.title}》课程将于 ${course.startDate} 开始，请准时参加。`;

    return this.createNotification(
      student.id,
      'course_start',
      title,
      content,
      'course',
      course.id
    );
  }

  async sendGradeNotification(grade: Grade, student: User, course: Course): Promise<Notification> {
    const title = '成绩已发布';
    const content = `您的《${course.title}》课程成绩已发布，得分：${grade.score} 分。`;

    return this.createNotification(
      student.id,
      'grade',
      title,
      content,
      'grade',
      grade.id
    );
  }

  async sendEnrollmentConfirmation(enrollment: Enrollment, student: User, course: Course): Promise<Notification> {
    const title = '报名成功';
    const content = `您已成功报名《${course.title}》课程。`;

    return this.createNotification(
      student.id,
      'enrollment',
      title,
      content,
      'course',
      course.id
    );
  }

  async sendAssignmentNotification(assignment: { id: number; title: string }, instructor: User, ungradedCount: number): Promise<Notification> {
    const title = '待批阅作业提醒';
    const content = `您的课程作业《${assignment.title}》有 ${ungradedCount} 份作业待批阅。`;

    return this.createNotification(
      instructor.id,
      'assignment',
      title,
      content,
      'assignment',
      assignment.id
    );
  }

  async sendBatchTrainingStartReminders(): Promise<void> {
    await dbService.init();
    const data = dbService.getData();

    const today = new Date();
    const threeDaysLater = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);

    const upcomingCourses = data.courses.filter(course => {
      const startDate = new Date(course.startDate);
      return startDate >= today && startDate <= threeDaysLater && course.status === 'published';
    });

    for (const course of upcomingCourses) {
      const enrollments = data.enrollments.filter(
        e => e.courseId === course.id && e.status === 'approved'
      );

      for (const enrollment of enrollments) {
        const student = data.users.find(u => u.id === enrollment.studentId);
        if (student) {
          const existingNotification = data.notifications.find(
            n => n.userId === student.id &&
                 n.relatedType === 'course' &&
                 n.relatedId === course.id &&
                 n.type === 'course_start'
          );

          if (!existingNotification) {
            await this.sendTrainingStartReminder(course, student);
          }
        }
      }
    }
  }
}

export const notificationService = new NotificationService();
