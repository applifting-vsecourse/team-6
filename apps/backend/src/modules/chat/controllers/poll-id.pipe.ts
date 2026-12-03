import { MAX_MESSAGE_ID } from '@/modules/chat/domain/message';
import {
  ArgumentMetadata,
  Injectable,
  NotFoundException,
  ParseIntPipe,
  PipeTransform,
} from '@nestjs/common';

/**
 * A poll id is a Postgres SERIAL, so anything outside its range cannot exist: answer the
 * stable `poll_not_found` instead of letting Prisma fail on it as a 500.
 */
@Injectable()
export class PollIdPipe implements PipeTransform<string, Promise<number>> {
  private readonly integer = new ParseIntPipe();

  async transform(value: string, metadata: ArgumentMetadata): Promise<number> {
    const id = await this.integer.transform(value, metadata);
    if (id < 1 || id > MAX_MESSAGE_ID) {
      throw new NotFoundException({
        code: 'poll_not_found',
        message: 'Poll not found',
      });
    }
    return id;
  }
}
