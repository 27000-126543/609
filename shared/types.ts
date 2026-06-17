export type UserRole = 'admin' | 'instructor' | 'student';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  email?: string;
  createdAt: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export type CourseStatus = 'draft' | 'published' | 'completed';

export interface Course {
  id: number;
  title: string;
  description: string;
  instructorId: number;
  startDate: string;
  endDate: string;
  enrollmentDeadline: string;
  maxStudents: number;
  status: CourseStatus;
  createdAt: string;
}

export interface CourseWithDetails extends Course {
  instructor?: User;
  enrollments?: Enrollment[];
  enrollmentsCount?: number;
}

export type EnrollmentStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export interface Enrollment {
  id: number;
  courseId: number;
  studentId: number;
  status: EnrollmentStatus;
  enrolledAt: string;
}

export interface EnrollmentWithDetails extends Enrollment {
  course?: CourseWithDetails;
  student?: User;
}

export interface Courseware {
  id: number;
  courseId: number;
  title: string;
  description: string;
  filePath?: string;
  fileType?: string;
  fileSize?: number;
  createdAt: string;
}

export interface Assignment {
  id: number;
  courseId: number;
  title: string;
  description: string;
  deadline?: string;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: number;
  assignmentId: number;
  studentId: number;
  content: string;
  attachmentPath?: string;
  score?: number;
  feedback?: string;
  submittedAt: string;
  gradedAt?: string;
}

export interface AssignmentWithDetails extends Assignment {
  submissions?: AssignmentSubmission[];
  submissionsCount?: number;
  ungradedCount?: number;
}

export interface Grade {
  id: number;
  courseId: number;
  studentId: number;
  submissionId?: number;
  score: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GradeWithDetails extends Grade {
  course?: Course;
  student?: User;
}

export type NotificationType = 'course_start' | 'enrollment' | 'grade' | 'assignment' | 'system';

export interface Notification {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  content: string;
  relatedType?: string;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface Database {
  users: UserWithPassword[];
  courses: Course[];
  enrollments: Enrollment[];
  courseware: Courseware[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  grades: Grade[];
  notifications: Notification[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  user: User;
  token: string;
}
