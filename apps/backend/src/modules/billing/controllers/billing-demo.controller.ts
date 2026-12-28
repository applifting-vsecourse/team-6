import { BillingDemoService } from '@/modules/billing/services/billing-demo.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AdminGuard } from '@/shared/auth/guards/admin.guard';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  DemoAccountDto,
  EnableDemoDto,
  SetDemoStateDto,
} from './dto/billing-demo.dto';

@ApiTags('billing')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@UseGuards(AuthenticatedUserGuard)
@Controller('me/billing/demo')
export class BillingDemoController {
  constructor(private readonly demoService: BillingDemoService) {}

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Move the caller's simulated subscription to a state",
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'billing_demo_off' })
  setState(
    @User() user: Identity,
    @Body() dto: SetDemoStateDto,
  ): Promise<void> {
    return this.demoService.setState(user.id, dto.state);
  }
}

@ApiTags('admin')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@ApiForbiddenResponse({ description: 'Not an admin' })
@UseGuards(AdminGuard)
@Controller('admin/billing-demo')
export class BillingDemoAdminController {
  constructor(private readonly demoService: BillingDemoService) {}

  @Get()
  @ApiOperation({ summary: 'Accounts with the payment demo on' })
  @ApiOkResponse({ type: DemoAccountDto, isArray: true })
  list(): Promise<DemoAccountDto[]> {
    return this.demoService.list();
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Turn the demo on, or start it over, unpaid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'billing_demo_account_not_found' })
  enable(@Body() dto: EnableDemoDto): Promise<void> {
    return this.demoService.enable(dto.email);
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Turn the demo off; the simulated state is gone' })
  @ApiNoContentResponse()
  disable(@Param('userId') userId: string): Promise<void> {
    return this.demoService.disable(userId);
  }
}
