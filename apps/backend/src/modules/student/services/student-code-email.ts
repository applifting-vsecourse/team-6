import { renderEmail } from '@/core/email/render';
import { StudentEmailCode } from '@/core/email/templates/student-email-code';

// Its own file so unit specs can mock it: their Jest setup does not load .tsx templates.
export const renderStudentCodeEmail = (code: string): Promise<string> =>
  renderEmail(StudentEmailCode, { code });
