import {
  Feed,
  FEED_REASONS,
  FORMING_PREVIEW_COUNT,
  FormingPreviewItem,
  KvintetDetails,
  NewKvintet,
  OpenKvintet,
  Preview,
  PREVIEW_ITEMS,
  PreviewAnswers,
  PreviewItem,
  toFeedItem,
} from '@/modules/kvintet/domain/kvintet';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import {
  MATCH_THRESHOLD,
  scoreKvintet,
  type MatchProfile,
  type MatchResult,
} from '@/modules/matching/matching';
import { ValidationFailedException } from '@/shared/errors/validation.pipe';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

const alreadyInKvintet = (): ConflictException =>
  new ConflictException({
    code: 'already_in_kvintet',
    message: 'The user is already in a kvintet',
  });

const notMember = (): ForbiddenException =>
  new ForbiddenException({
    code: 'forbidden',
    message: 'Caller is not a member of any kvintet',
  });

type RankedKvintet = { kvintet: OpenKvintet; matches: boolean } & MatchResult;

/**
 * Every open kvintet ranked for a profile, and the ones to suggest. The feed lists `ranked`;
 * the onboarding preview counts `suggested`.
 */
function rankFeed(
  me: MatchProfile,
  kvintets: OpenKvintet[],
): { fallback: boolean; ranked: RankedKvintet[]; suggested: RankedKvintet[] } {
  // Computed on every read: profile changes show on the next load. The repository lists
  // newest first and the sort is stable, so equal scores stay newest first.
  const ranked = kvintets
    .map((kvintet) => {
      const result = scoreKvintet(me, {
        categories: kvintet.categories,
        members: kvintet.members.map((member) => member.match),
      });
      return { kvintet, ...result, matches: result.score >= MATCH_THRESHOLD };
    })
    .sort((a, b) => b.score - a.score);
  const matching = ranked.filter((item) => item.matches);
  // A small pilot must never go without suggestions just because nothing fits well.
  const fallback = matching.length === 0 && ranked.length > 0;

  return { fallback, ranked, suggested: fallback ? ranked : matching };
}

/** The part of a feed item the onboarding preview shows. Picked by name, so nothing new leaks. */
function teaserOf(kvintet: OpenKvintet): PreviewItem {
  const {
    id,
    title,
    cover,
    capacity,
    memberCount,
    meetingFrequency,
    commonAvailability,
  } = toFeedItem(kvintet);
  return {
    id,
    title,
    cover,
    capacity,
    memberCount,
    meetingFrequency,
    commonAvailability,
  };
}

@Injectable()
export class KvintetService {
  private readonly logger = new Logger(KvintetService.name);

  constructor(private readonly repository: KvintetRepository) {}

  async membership(userId: string): Promise<{ isMember: boolean }> {
    return { isMember: await this.repository.isMember(userId) };
  }

  async feed(userId: string, categorySlug?: string): Promise<Feed> {
    // The feed never lists the caller's own kvintet; the client sends them elsewhere.
    if (await this.repository.isMember(userId)) throw alreadyInKvintet();

    // An unknown slug is a client error, not an empty feed.
    if (categorySlug && !(await this.repository.categoryExists(categorySlug))) {
      throw new ValidationFailedException([
        { field: 'category', code: 'isIn' },
      ]);
    }

    const [me, kvintets] = await Promise.all([
      this.repository.findMatchProfile(userId),
      this.repository.findOpenKvintets(categorySlug),
    ]);

    const { fallback, ranked } = rankFeed(me, kvintets);

    // Data for tuning the weights (story #132). Analytics must never break the feed.
    try {
      await this.repository.recordFeedSnapshot(
        userId,
        fallback,
        ranked.map(({ kvintet, score }) => ({
          kvintetId: kvintet.id,
          score,
        })),
      );
    } catch {
      this.logger.warn('Could not record a feed snapshot');
    }

    return {
      fallback,
      items: ranked.map(({ kvintet, reasons, matches }) => ({
        ...toFeedItem(kvintet),
        reasons: reasons.slice(0, FEED_REASONS),
        matches,
      })),
    };
  }

  /**
   * How many kvintets fit onboarding answers that may not be saved yet.
   * Not a feed load: no snapshot is recorded.
   */
  async preview(userId: string, answers: PreviewAnswers): Promise<Preview> {
    if (await this.repository.isMember(userId)) throw alreadyInKvintet();

    const [me, kvintets] = await Promise.all([
      this.repository.buildMatchProfile(answers),
      this.repository.findOpenKvintets(),
    ]);
    const { fallback, suggested } = rankFeed(me, kvintets);

    return {
      count: suggested.length,
      fallback,
      items: suggested
        .slice(0, PREVIEW_ITEMS)
        .map(({ kvintet }) => teaserOf(kvintet)),
    };
  }

  /** The newest forming kvintets for the signed-out landing page; no ranking, nothing is recorded. */
  async formingPreview(): Promise<{ items: FormingPreviewItem[] }> {
    const kvintets = await this.repository.findOpenKvintets(
      undefined,
      FORMING_PREVIEW_COUNT,
    );
    return {
      items: kvintets.map((kvintet) => {
        const { id, title, categories, cover, capacity, memberCount, members } =
          toFeedItem(kvintet);
        return {
          id,
          title,
          categories,
          cover,
          capacity,
          memberCount,
          members: members.map(({ position }) => ({ position })),
        };
      }),
    };
  }

  async start(userId: string, kvintet: NewKvintet): Promise<{ id: string }> {
    const outcome = await this.repository.start(userId, kvintet);
    if (outcome.result === 'unknown_category') {
      throw new ValidationFailedException([
        { field: 'categorySlugs', code: 'isIn' },
      ]);
    }
    if (outcome.result === 'already_member') throw alreadyInKvintet();
    return { id: outcome.id };
  }

  async join(userId: string, kvintetId: string): Promise<void> {
    const outcome = await this.repository.join(userId, kvintetId);
    if (outcome === 'not_found') throw new NotFoundException();
    if (outcome === 'already_member') throw alreadyInKvintet();
    if (outcome === 'not_open') {
      throw new ConflictException({
        code: 'kvintet_not_open',
        message: 'The kvintet is full or no longer open',
      });
    }
  }

  /** `null` for someone in no kvintet: an answer, not an error. */
  getMyKvintet(userId: string): Promise<KvintetDetails | null> {
    return this.repository.findKvintetDetailsByUserId(userId);
  }

  async vote(userId: string): Promise<KvintetDetails> {
    const membership = await this.repository.findMembership(userId);
    if (!membership) throw notMember();

    const outcome = await this.repository.vote(membership.kvintetId, userId);
    if (outcome === 'not_found') throw new NotFoundException();
    if (outcome === 'not_member') throw notMember();
    if (outcome === 'not_voting') {
      throw new ConflictException({
        code: 'voting_not_open',
        message: 'The kvintet has started or has too few members to vote',
      });
    }
    if (outcome === 'already_voted') {
      throw new ConflictException({
        code: 'already_voted',
        message: 'The user has already voted',
      });
    }

    const updated = await this.repository.findKvintetDetailsByUserId(userId);

    if (!updated) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'not_found',
        message: 'Kvintet not found after voting',
      });
    }

    return updated;
  }

  async markBeginsSeen(userId: string): Promise<void> {
    await this.repository.markBeginsSeen(userId);
  }

  async leave(userId: string): Promise<{ success: boolean }> {
    const membership = await this.repository.findMembership(userId);
    if (!membership) throw notMember();

    const outcome = await this.repository.leave(membership.kvintetId, userId);
    if (outcome === 'not_found') throw new NotFoundException();
    if (outcome === 'not_member') throw notMember();
    return { success: true };
  }
}
