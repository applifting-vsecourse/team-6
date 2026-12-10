import { StudentController } from '@/modules/student/controllers/student.controller';
import { StudentService } from '@/modules/student/services/student.service';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { mock } from 'jest-mock-extended';

// See account.controller.spec.ts: the real guard pulls in modules this Jest setup does not load.
jest.mock('@/shared/auth/providers/better-auth.provider', () => ({
  InjectBetterAuth: (): undefined => undefined,
}));
jest.mock('@/shared/auth/utils/get-session-from-request', () => ({
  getSessionFromRequest: jest.fn(),
}));
jest.mock('@/modules/student/services/student-code-email', () => ({}));

describe('StudentController', () => {
  const service = mock<StudentService>();
  const controller = new StudentController(service);
  const user: Identity = {
    id: 'u1',
    name: 'Jan',
    email: 'jan@example.com',
    role: 'user',
  };

  it('requires AuthenticatedUserGuard on the controller', () => {
    expect(Reflect.getMetadata('__guards__', StudentController)).toContain(
      AuthenticatedUserGuard,
    );
  });

  it('acts for the signed-in user only', async () => {
    await controller.requestCode(user, { email: 'jan@cuni.cz' });
    await controller.confirmCode(user, { code: '123456' });
    await controller.getStatus(user);

    expect(service.requestCode).toHaveBeenCalledWith('u1', 'jan@cuni.cz');
    expect(service.confirmCode).toHaveBeenCalledWith('u1', '123456');
    expect(service.getStatus).toHaveBeenCalledWith('u1');
  });
});
