import {
  ArgumentMetadata,
  Injectable,
  NotFoundException,
  ParseIntPipe,
  PipeTransform,
} from '@nestjs/common';

// A place id is a Postgres SERIAL: anything outside its range cannot exist.
const MAX_PLACE_ID = 2_147_483_647;

@Injectable()
export class PlaceIdPipe implements PipeTransform<string, Promise<number>> {
  private readonly integer = new ParseIntPipe();

  async transform(value: string, metadata: ArgumentMetadata): Promise<number> {
    const id = await this.integer.transform(value, metadata);
    if (id < 1 || id > MAX_PLACE_ID) {
      throw new NotFoundException({
        code: 'place_not_found',
        message: 'Place not found',
      });
    }
    return id;
  }
}
