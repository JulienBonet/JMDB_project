const { cleanStudioName } = require('../src/utils/studio');

describe('cleanStudioName', () => {
  // Vérifie qu'un nom valide reste inchangé.
  it('should preserve a valid studio name', () => {
    expect(cleanStudioName('Warner Bros')).toBe('Warner Bros');
  });

  // Vérifie que les slashs sont remplacés par des tirets.
  it('should replace slashes with hyphens', () => {
    expect(cleanStudioName('Universal / Pictures')).toBe('Universal - Pictures');
  });

  // Vérifie la suppression des espaces au début et à la fin.
  it('should trim leading and trailing spaces', () => {
    expect(cleanStudioName('  Warner Bros  ')).toBe('Warner Bros');
  });

  // Vérifie que plusieurs espaces consécutifs deviennent un seul espace.
  it('should replace multiple spaces with a single space', () => {
    expect(cleanStudioName('Warner   Bros')).toBe('Warner Bros');
  });

  // Vérifie qu'une entrée invalide renvoie une chaîne vide.
  it('should return an empty string for invalid input', () => {
    expect(cleanStudioName(null)).toBe('');
    expect(cleanStudioName('')).toBe('');
    expect(cleanStudioName(123)).toBe('');
  });
});
