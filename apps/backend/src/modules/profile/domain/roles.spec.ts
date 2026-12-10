import { rolesOf, rolesToSave } from './roles';

describe('rolesOf', () => {
  it.each([
    [{ roles: ['a', 'b'], position: 'c' }, ['a', 'b']],
    [{ roles: [], position: 'c' }, ['c']],
    [{ roles: null, position: 'c' }, ['c']],
    [{ roles: null, position: null }, []],
    [{ roles: [], position: '' }, []],
  ])('reads %j as %j', (profile, expected) => {
    expect(rolesOf(profile)).toEqual(expected);
  });
});

describe('rolesToSave', () => {
  it('takes the position from the first role', () => {
    expect(rolesToSave({ roles: ['a', 'b'], position: 'c' })).toEqual({
      roles: ['a', 'b'],
      position: 'a',
    });
  });

  it('turns a position alone into the only role', () => {
    const expected = { roles: ['c'], position: 'c' };

    expect(rolesToSave({ position: 'c' })).toEqual(expected);
    expect(rolesToSave({ roles: [], position: 'c' })).toEqual(expected);
  });

  it('clears both when the roles are emptied', () => {
    expect(rolesToSave({ roles: [] })).toEqual({ roles: [], position: null });
  });

  it('changes nothing when neither came in', () => {
    expect(rolesToSave({})).toEqual({});
  });
});
