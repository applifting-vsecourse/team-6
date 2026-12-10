import {
  normalizeEmail,
  sameHash,
  studentCodeHash,
  studentEmailHash,
  studentStatus,
  universityDomainOf,
} from './student';

describe('student domain', () => {
  it('normalizes case, whitespace and +tags', () => {
    expect(normalizeEmail('  Jan.Novak+kvintet@Student.CUNI.cz ')).toBe(
      'jan.novak@student.cuni.cz',
    );
  });

  it.each([
    ['jan@cuni.cz', 'cuni.cz'],
    ['jan@student.cuni.cz', 'cuni.cz'],
    ['xnovak00@stud.fit.vutbr.cz', 'vutbr.cz'],
    ['JAN@MAIL.MUNI.CZ', 'muni.cz'],
  ])('accepts %s as %s', (email, domain) => {
    expect(universityDomainOf(email)).toBe(domain);
  });

  it.each(['jan@gmail.com', 'jan@notcuni.cz', 'jan@cuni.cz.evil.com', 'jan'])(
    'rejects %s',
    (email) => {
      expect(universityDomainOf(email)).toBeNull();
    },
  );

  describe('studentStatus', () => {
    const verifiedAt = new Date('2026-03-01T10:00:00Z');

    it('is none without a verification', () => {
      expect(studentStatus(null, new Date())).toEqual({
        status: 'none',
        domain: null,
        verifiedUntil: null,
      });
    });

    it('is verified for one year', () => {
      expect(
        studentStatus(
          { domain: 'cuni.cz', verifiedAt },
          new Date('2027-03-01T09:59:59Z'),
        ),
      ).toEqual({
        status: 'verified',
        domain: 'cuni.cz',
        verifiedUntil: new Date('2027-03-01T10:00:00Z'),
      });
    });

    it('expires after one year', () => {
      expect(
        studentStatus(
          { domain: 'cuni.cz', verifiedAt },
          new Date('2027-03-01T10:00:00Z'),
        ).status,
      ).toBe('expired');
    });
  });

  it('hashes one address the same however it is written, and keys it', () => {
    expect(studentEmailHash('s', 'Jan+a@cuni.cz')).toBe(
      studentEmailHash('s', 'jan@cuni.cz'),
    );
    expect(studentEmailHash('other', 'jan@cuni.cz')).not.toBe(
      studentEmailHash('s', 'jan@cuni.cz'),
    );
  });

  it('binds a code hash to the user', () => {
    const hash = studentCodeHash('s', 'u1', '123456');
    expect(sameHash(hash, studentCodeHash('s', 'u1', '123456'))).toBe(true);
    expect(sameHash(hash, studentCodeHash('s', 'u2', '123456'))).toBe(false);
  });
});
