const { cleanTags } = require('../src/utils/tags');

describe('cleanTags', () => {
  it('should convert tags to lowercase', () => {
    expect(cleanTags(['ACTION'])).toEqual(['action']);
  });

  it('should split tags separated by commas', () => {
    expect(cleanTags(['Action, Aventure'])).toEqual(['action', 'aventure']);
  });

  it('should remove unnecessary spaces', () => {
    expect(cleanTags([' Action '])).toEqual(['action']);
  });

  it('should remove duplicates regardless of case', () => {
    expect(cleanTags(['Action, ACTION'])).toEqual(['action']);
  });

  it('should ignore empty and single-character tags', () => {
    expect(cleanTags(['', 'A', 'SF'])).toEqual(['sf']);
  });

  it('should support TMDB tag objects', () => {
    expect(cleanTags([{ name: 'Action, Aventure' }])).toEqual(['action', 'aventure']);
  });

  it('should support mixed strings and TMDB objects', () => {
    expect(cleanTags(['Action', { name: 'Aventure, Drame' }])).toEqual([
      'action',
      'aventure',
      'drame',
    ]);
  });
});
