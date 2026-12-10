import { PrismaModule } from '@/core/prisma/prisma.module';
import { MessageController } from '@/modules/chat/controllers/message.controller';
import { PollController } from '@/modules/chat/controllers/poll.controller';
import { MessageRepository } from '@/modules/chat/repositories/message.repository';
import { PollRepository } from '@/modules/chat/repositories/poll.repository';
import { MessageService } from '@/modules/chat/services/message.service';
import { PollService } from '@/modules/chat/services/poll.service';
import { KvintetModule } from '@/modules/kvintet/kvintet.module';
import { ProfileModule } from '@/modules/profile/profile.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';

@Module({
  // OnboardedGuard reads the profile, MemberGuard the membership.
  imports: [PrismaModule, AuthModule, ProfileModule, KvintetModule],
  controllers: [MessageController, PollController],
  providers: [MessageService, MessageRepository, PollService, PollRepository],
})
export class ChatModule {}
