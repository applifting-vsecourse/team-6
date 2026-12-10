import { StudentService } from '@/modules/student/services/student.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  ConfirmStudentCodeDto,
  RequestStudentCodeDto,
  StudentStatusDto,
} from './dto/student.dto';

@ApiTags('student')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@UseGuards(AuthenticatedUserGuard)
@Controller('me/student')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get()
  @ApiOperation({ summary: 'Student status of the current user' })
  @ApiOkResponse({ type: StudentStatusDto })
  getStatus(@User() user: Identity): Promise<StudentStatusDto> {
    return this.studentService.getStatus(user.id);
  }

  @Post('email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Send a verification code to a university e-mail',
  })
  @ApiNoContentResponse({ description: 'Code sent' })
  @ApiBadRequestResponse({
    description: 'student_email_domain_not_allowed or validation_failed',
  })
  @ApiConflictResponse({ description: 'student_email_taken' })
  async requestCode(
    @User() user: Identity,
    @Body() dto: RequestStudentCodeDto,
  ): Promise<void> {
    await this.studentService.requestCode(user.id, dto.email);
  }

  @Post('email/confirm')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Confirm the code and become a verified student' })
  @ApiOkResponse({ type: StudentStatusDto })
  @ApiBadRequestResponse({ description: 'student_code_invalid' })
  @ApiConflictResponse({ description: 'student_email_taken' })
  confirmCode(
    @User() user: Identity,
    @Body() dto: ConfirmStudentCodeDto,
  ): Promise<StudentStatusDto> {
    return this.studentService.confirmCode(user.id, dto.code);
  }
}
