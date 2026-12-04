// Crée un faux client MySQL pour les tests.
const createMockDb = () => ({
  // Simule db.query() et renvoie par défaut un résultat vide.
  query: jest.fn().mockResolvedValue([[], []]),
});

module.exports = createMockDb;
