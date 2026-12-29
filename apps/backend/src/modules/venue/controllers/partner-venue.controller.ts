import { PHOTO_MAX_BYTES } from '@/modules/venue/domain/image';
import {
  PartnerVenueService,
  VenueDetail,
} from '@/modules/venue/services/partner-venue.service';
import { AdminGuard } from '@/shared/auth/guards/admin.guard';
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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  PartnerVenueDetailDto,
  SaveVenueDto,
  VenueOverviewDto,
} from './dto/venue.dto';

/** Partner venues (#293): the only routes that return the fee, dates, contact and note. */
@ApiTags('admin')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@ApiForbiddenResponse({ description: 'Not an admin' })
@UseGuards(AdminGuard)
@Controller('admin/venues')
export class PartnerVenueController {
  constructor(private readonly service: PartnerVenueService) {}

  @Get()
  @ApiOperation({ summary: 'All partner venues with their numbers' })
  @ApiOkResponse({ type: VenueOverviewDto })
  overview(): Promise<VenueOverviewDto> {
    return this.service.overview();
  }

  @Post()
  @ApiOperation({ summary: 'Add a partner venue' })
  @ApiCreatedResponse({ type: PartnerVenueDetailDto })
  @ApiBadRequestResponse({ description: 'validation_failed' })
  create(@Body() dto: SaveVenueDto): Promise<VenueDetail> {
    return this.service.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: "One venue with this month's numbers" })
  @ApiOkResponse({ type: PartnerVenueDetailDto })
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  get(@Param('id') id: string): Promise<VenueDetail> {
    return this.service.get(id);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Replace a venue',
    description:
      'Saving an ended venue renews the partnership, unless `partnerUntil` has passed.',
  })
  @ApiOkResponse({ type: PartnerVenueDetailDto })
  @ApiBadRequestResponse({ description: 'validation_failed' })
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  update(
    @Param('id') id: string,
    @Body() dto: SaveVenueDto,
  ): Promise<VenueDetail> {
    return this.service.update(id, dto);
  }

  @Put(':id/photo')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: PHOTO_MAX_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Set the photo (field `photo`)',
    description: 'JPG or PNG, at least 800 x 600 px, up to 5 MB.',
  })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({
    description: 'venue_photo_type or venue_photo_small',
  })
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  savePhoto(
    @Param('id') id: string,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<void> {
    return this.service.savePhoto(id, file?.buffer);
  }

  @Delete(':id/photo')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove the photo' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  deletePhoto(@Param('id') id: string): Promise<void> {
    return this.service.deletePhoto(id);
  }

  @Post(':id/pause')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Stop suggesting the venue',
    description: 'Groups that already agreed on it keep the discount.',
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  pause(@Param('id') id: string): Promise<void> {
    return this.service.setPaused(id, true);
  }

  @Post(':id/resume')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Suggest a paused venue again' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  resume(@Param('id') id: string): Promise<void> {
    return this.service.setPaused(id, false);
  }

  @Post(':id/end')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'End the partnership now; the venue and its numbers stay',
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  end(@Param('id') id: string): Promise<void> {
    return this.service.end(id);
  }
}
