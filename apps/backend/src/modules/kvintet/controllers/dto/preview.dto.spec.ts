import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PreviewRequestDto } from './preview.dto';

const errorsFor = async (body: object): Promise<string[]> =>
  (await validate(plainToInstance(PreviewRequestDto, body))).map(
    (error) => error.property,
  );

describe('PreviewRequestDto', () => {
  it('accepts nothing at all and a full set of answers', async () => {
    await expect(errorsFor({})).resolves.toEqual([]);
    await expect(
      errorsFor({
        roles: ['software-engineer'],
        teachTagIds: ['1'],
        learnTagIds: ['2'],
        interestTagIds: ['3'],
        weekdays: true,
        weekends: false,
        mornings: false,
        afternoons: false,
        evenings: true,
        latitude: null,
        longitude: null,
        radiusKm: 25,
        expectations: ['learn_new'],
        meetingFrequency: 'WEEKLY',
      }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['roles', Array(21).fill('a')],
    ['roles', ['a'.repeat(101)]],
    ['teachTagIds', ['abc']],
    ['learnTagIds', Array(51).fill('1')],
    ['interestTagIds', ['9999999999']],
    ['weekdays', 'yes'],
    ['latitude', 91],
    ['longitude', -181],
    ['radiusKm', 501],
    ['expectations', ['a'.repeat(201)]],
    ['meetingFrequency', 'DAILY'],
  ])('rejects a bad %s', async (field, value) => {
    await expect(errorsFor({ [field]: value })).resolves.toEqual([field]);
  });
});
