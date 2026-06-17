export const validateScore = (score: number): { valid: boolean; error?: string } => {
  if (score === null || score === undefined) {
    return { valid: false, error: '分数不能为空' };
  }
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return { valid: false, error: '分数必须是有效数字' };
  }
  if (score < 0 || score > 100) {
    return { valid: false, error: '分数必须在 0-100 之间' };
  }
  return { valid: true };
};

export const validateEmail = (email: string): { valid: boolean; error?: string } => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: '邮箱格式不正确' };
  }
  return { valid: true };
};

export const validateDates = (
  startDate: string,
  endDate: string,
  enrollmentDeadline: string
): { valid: boolean; error?: string } => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const deadline = new Date(enrollmentDeadline);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || Number.isNaN(deadline.getTime())) {
    return { valid: false, error: '日期格式不正确' };
  }

  if (end <= start) {
    return { valid: false, error: '结束日期必须晚于开始日期' };
  }

  if (deadline >= start) {
    return { valid: false, error: '报名截止日期必须早于培训开始日期' };
  }

  return { valid: true };
};

export const validateEnrollmentDeadline = (deadline: string): { valid: boolean; error?: string } => {
  const deadlineDate = new Date(deadline);
  const now = new Date();

  if (Number.isNaN(deadlineDate.getTime())) {
    return { valid: false, error: '日期格式不正确' };
  }

  if (now > deadlineDate) {
    return { valid: false, error: '已超过报名截止日期' };
  }

  return { valid: true };
};

export const validateRequired = (data: Record<string, unknown>, requiredFields: string[]): { valid: boolean; error?: string } => {
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      return { valid: false, error: `${field} 不能为空` };
    }
  }
  return { valid: true };
};
