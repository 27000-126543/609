export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validateScore = (score: number): boolean => {
  return score >= 0 && score <= 100;
};

export const validateRequired = (value: string | number | undefined | null): boolean => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
};

export const validateDateRange = (startDate: string, endDate: string): boolean => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return start <= end;
};

export const validateFutureDate = (date: string): boolean => {
  const targetDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return targetDate >= today;
};

export interface ValidationResult {
  valid: boolean;
  message?: string;
}

export const validateEmailWithMessage = (email: string): ValidationResult => {
  if (!validateRequired(email)) {
    return { valid: false, message: '邮箱不能为空' };
  }
  if (!validateEmail(email)) {
    return { valid: false, message: '请输入有效的邮箱地址' };
  }
  return { valid: true };
};

export const validateScoreWithMessage = (score: number): ValidationResult => {
  if (score === undefined || score === null) {
    return { valid: false, message: '分数不能为空' };
  }
  if (!validateScore(score)) {
    return { valid: false, message: '分数必须在 0-100 之间' };
  }
  return { valid: true };
};

export const validateRequiredWithMessage = (
  value: string | number | undefined | null,
  fieldName: string
): ValidationResult => {
  if (!validateRequired(value)) {
    return { valid: false, message: `${fieldName}不能为空` };
  }
  return { valid: true };
};
