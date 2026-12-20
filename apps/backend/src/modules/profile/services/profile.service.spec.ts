import {
  MeetingFrequency,
  ProfileEntity,
  ProfileTagEntity,
  TagKind,
} from '@/modules/profile/domain/profile.entity';
import { ProfileRepository } from '@/modules/profile/repositories/profile.repository';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  let service: ProfileService;
  let repository: {
    findByUserId: jest.Mock;
    saveProfile: jest.Mock;
    markTourCompleted: jest.Mock;
  };

  beforeEach(() => {
    repository = {
      findByUserId: jest.fn(),
      saveProfile: jest.fn(),
      markTourCompleted: jest.fn(),
    };
    service = new ProfileService(repository as unknown as ProfileRepository);
  });

  it('returns null if profile does not exist', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue(null);

    const result = await service.getProfile('u1');

    expect(result).toBeNull();
    expect(repository.findByUserId).toHaveBeenCalledWith('u1');
  });

  it('returns profile entity from repository', async (): Promise<void> => {
    const entity = new ProfileEntity(
      'u1',
      'Software Engineer',
      ['learn_new'],
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      true,
      'c1',
      'Praha',
      15,
      'English preferred',
      new Date('2026-10-21T12:00:00Z'),
      [
        new ProfileTagEntity('t1', 'python', TagKind.TEACH),
        new ProfileTagEntity('t2', 'sql', TagKind.LEARN),
        new ProfileTagEntity('t3', 'hiking', TagKind.INTEREST),
      ],
    );

    repository.findByUserId.mockResolvedValue(entity);

    const result = await service.getProfile('u1');

    expect(result).toBe(entity);
  });

  it('delegates saveProfile to repository', async (): Promise<void> => {
    const savedEntity = new ProfileEntity(
      'u1',
      'Designer',
      [],
      MeetingFrequency.BIWEEKLY,
      false,
      true,
      true,
      false,
      false,
      'c2',
      'Brno',
      10,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
    );

    repository.saveProfile.mockResolvedValue(savedEntity);

    const result = await service.saveProfile('u1', {
      position: 'Designer',
      teachTagIds: [],
      learnTagIds: [],
      interestTagIds: [],
      weekdays: false,
      weekends: true,
      mornings: true,
      afternoons: false,
      evenings: false,
      cityId: 'c2',
      radiusKm: 10,
      meetingFrequency: MeetingFrequency.BIWEEKLY,
      completeOnboarding: true,
    });

    expect(result).toBe(savedEntity);
    expect(repository.saveProfile).toHaveBeenCalledWith('u1', {
      position: 'Designer',
      roles: ['Designer'],
      teachTagIds: [],
      learnTagIds: [],
      interestTagIds: [],
      weekdays: false,
      weekends: true,
      mornings: true,
      afternoons: false,
      evenings: false,
      cityId: 'c2',
      radiusKm: 10,
      meetingFrequency: MeetingFrequency.BIWEEKLY,
      completeOnboarding: true,
    });
  });

  it('allows saving partial profile when completeOnboarding is false for un-onboarded user', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue(null);
    repository.saveProfile.mockResolvedValue({} as ProfileEntity);

    await service.saveProfile('u1', {
      position: '',
      roles: [],
      teachTagIds: [],
      learnTagIds: [],
      interestTagIds: [],
      weekdays: false,
      weekends: false,
      mornings: false,
      afternoons: false,
      evenings: false,
      cityId: null,
      radiusKm: null,
      completeOnboarding: false,
    });

    expect(repository.saveProfile).toHaveBeenCalled();
  });

  it('throws BadRequestException when already-onboarded user saves profile without roles', async (): Promise<void> => {
    const existingOnboarded = new ProfileEntity(
      'u1',
      'Engineer',
      null,
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      false,
      'c1',
      'Praha',
      25,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
    );
    repository.findByUserId.mockResolvedValue(existingOnboarded);

    try {
      await service.saveProfile('u1', {
        position: '',
        roles: [],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: true,
        afternoons: false,
        evenings: false,
        cityId: 'c1',
        radiusKm: 25,
        completeOnboarding: false,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_ROLE_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when already-onboarded user saves profile without location', async (): Promise<void> => {
    const existingOnboarded = new ProfileEntity(
      'u1',
      'Engineer',
      null,
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      false,
      'c1',
      'Praha',
      25,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
    );
    repository.findByUserId.mockResolvedValue(existingOnboarded);

    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: true,
        afternoons: false,
        evenings: false,
        cityId: null,
        latitude: null,
        longitude: null,
        radiusKm: 25,
        completeOnboarding: false,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_LOCATION_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when already-onboarded user saves profile without availability', async (): Promise<void> => {
    const existingOnboarded = new ProfileEntity(
      'u1',
      'Engineer',
      null,
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      false,
      'c1',
      'Praha',
      25,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
    );
    repository.findByUserId.mockResolvedValue(existingOnboarded);

    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: false,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: 'c1',
        radiusKm: 25,
        completeOnboarding: false,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_AVAILABILITY_REQUIRED' }),
      );
    }
  });

  it('allows already-onboarded user to update profile when required fields are preserved', async (): Promise<void> => {
    const existingOnboarded = new ProfileEntity(
      'u1',
      'Engineer',
      null,
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      false,
      'c1',
      'Praha',
      25,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
    );
    repository.findByUserId.mockResolvedValue(existingOnboarded);
    const updatedEntity = {} as ProfileEntity;
    repository.saveProfile.mockResolvedValue(updatedEntity);

    const result = await service.saveProfile('u1', {
      position: 'Senior Engineer',
      roles: ['software-engineer'],
      teachTagIds: [],
      learnTagIds: [],
      interestTagIds: [],
      weekdays: true,
      weekends: false,
      mornings: true,
      afternoons: false,
      evenings: false,
      cityId: 'c1',
      radiusKm: 25,
      completeOnboarding: false,
    });

    expect(result).toBe(updatedEntity);
    expect(repository.saveProfile).toHaveBeenCalled();
  });

  it('throws BadRequestException when completing onboarding without roles', async (): Promise<void> => {
    try {
      await service.saveProfile('u1', {
        position: '',
        roles: [],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: 'c1',
        radiusKm: 10,
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_ROLE_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when completing onboarding without location', async (): Promise<void> => {
    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: null,
        latitude: null,
        longitude: null,
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_LOCATION_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when completing onboarding with blank whitespace city and no coordinates', async (): Promise<void> => {
    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: '   ',
        latitude: null,
        longitude: null,
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_LOCATION_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when completing onboarding without any availability slot', async (): Promise<void> => {
    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: false,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: 'c1',
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_AVAILABILITY_REQUIRED' }),
      );
    }
  });

  it('throws BadRequestException when completing onboarding without meeting frequency', async (): Promise<void> => {
    try {
      await service.saveProfile('u1', {
        position: 'Engineer',
        roles: ['software-engineer'],
        teachTagIds: [],
        learnTagIds: [],
        interestTagIds: [],
        weekdays: true,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: false,
        cityId: 'c1',
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_FREQUENCY_REQUIRED' }),
      );
    }
  });

  it('completes onboarding with map coordinates only, without a city', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue(null);
    const saved = {} as ProfileEntity;
    repository.saveProfile.mockResolvedValue(saved);

    const result = await service.saveProfile('u1', {
      position: 'Engineer',
      roles: ['software-engineer'],
      teachTagIds: [],
      learnTagIds: [],
      interestTagIds: [],
      weekdays: true,
      weekends: false,
      mornings: false,
      afternoons: false,
      evenings: true,
      cityId: null,
      latitude: 50.07,
      longitude: 14.43,
      radiusKm: 10,
      meetingFrequency: MeetingFrequency.WEEKLY,
      completeOnboarding: true,
    });

    expect(result).toBe(saved);
    expect(repository.saveProfile).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ latitude: 50.07, longitude: 14.43 }),
    );
  });

  it('rejects completeOnboarding with an empty payload for a new user', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue(null);
    try {
      await service.saveProfile('u1', {
        completeOnboarding: true,
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({ code: 'PROFILE_ROLE_REQUIRED' }),
      );
    }
  });

  it('allows onboarded user to perform partial update omitting required fields without erasing them', async (): Promise<void> => {
    const existingOnboarded = new ProfileEntity(
      'u1',
      'Engineer',
      null,
      MeetingFrequency.WEEKLY,
      true,
      false,
      false,
      false,
      false,
      'c1',
      'Praha',
      25,
      null,
      new Date('2026-10-21T12:00:00Z'),
      [],
      ['software-engineer'],
      50.08,
      14.43,
    );
    repository.findByUserId.mockResolvedValue(existingOnboarded);
    const updatedEntity = {} as ProfileEntity;
    repository.saveProfile.mockResolvedValue(updatedEntity);

    const result = await service.saveProfile('u1', {
      note: 'Just updating the note',
    });

    expect(result).toBe(updatedEntity);
    expect(repository.saveProfile).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ note: 'Just updating the note' }),
    );
  });

  it('does not let an onboarded user empty their roles, also without sending a position', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue({
      position: 'Engineer',
      roles: ['Engineer'],
      onboardingCompletedAt: new Date('2026-10-21T12:00:00Z'),
    } as ProfileEntity);

    await expect(
      service.saveProfile('u1', { roles: [] }),
    ).rejects.toMatchObject({ response: { code: 'PROFILE_ROLE_REQUIRED' } });
    expect(repository.saveProfile).not.toHaveBeenCalled();
  });

  it('answers 404 when the profile is gone after the save', async (): Promise<void> => {
    repository.findByUserId.mockResolvedValue(null);
    repository.saveProfile.mockResolvedValue(null);

    await expect(
      service.saveProfile('u1', { note: 'Hello' }),
    ).rejects.toMatchObject({
      status: 404,
      response: { code: 'PROFILE_NOT_FOUND' },
    });
  });

  describe('markTourCompleted', () => {
    it('returns the profile the repository marked', async (): Promise<void> => {
      const entity = new ProfileEntity(
        'u1',
        null,
        [],
        null,
        false,
        false,
        false,
        false,
        false,
        null,
        null,
        null,
        null,
        null,
        [],
        [],
        null,
        null,
        new Date('2026-11-10T12:00:00Z'),
      );
      repository.markTourCompleted.mockResolvedValue(entity);

      await expect(service.markTourCompleted('u1')).resolves.toBe(entity);
      expect(repository.markTourCompleted).toHaveBeenCalledWith('u1');
    });

    it('throws NotFoundException when the user has no profile', async (): Promise<void> => {
      repository.markTourCompleted.mockResolvedValue(null);

      await expect(service.markTourCompleted('u1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
