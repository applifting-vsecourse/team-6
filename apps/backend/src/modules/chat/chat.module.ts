import { PrismaModule } from '@/core/prisma/prisma.module';
import { MessageController } from '@/modules/chat/controllers/message.controller';
import { PollController } from '@/modules/chat/controllers/poll.controller';
import { MessageRepository } from '@/modules/chat/repositories/message.repository';
import { PollRepository } from '@/modules/chat/repositories/poll.repository';
import { MessageService } from '@/modules/chat/services/message.service';
import { PollService } from '@/modules/chat/services/poll.service';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [MessageController, PollController],
  providers: [MessageService, MessageRepository, PollService, PollRepository],
})
export class ChatModule {}
