const express = require('express');
const request = require('supertest');

jest.mock('../src/models/favoriteModel', () => ({
  insertFavorite: jest.fn(),
  removeFavorite: jest.fn(),
  findAllFavoriteByUser: jest.fn(),
  isFavorite: jest.fn(),
}));

const {
  insertFavorite,
  removeFavorite,
  findAllFavoriteByUser,
  isFavorite,
} = require('../src/models/favoriteModel');

const favoriteController = require('../src/controllers/favoriteControllers');

const app = express();
app.use(express.json());

// Simulation d'un utilisateur authentifié.
app.use((req, res, next) => {
  req.user = { id: 2 };
  next();
});

app.post('/favorites', favoriteController.addFavorite);
app.delete('/favorites', favoriteController.unFavorite);
app.get('/favorites', favoriteController.getAllFavoritesByUser);
app.get('/favorites/:movieId', favoriteController.isFavorite);

describe('favoriteController - addFavorite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should use the authenticated user ID instead of the userId from the body', async () => {
    const response = await request(app).post('/favorites').send({ movieId: 42, userId: 999 });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Favori ajouté');

    expect(insertFavorite).toHaveBeenCalledWith(2, 42);
    expect(insertFavorite).not.toHaveBeenCalledWith(999, 42);
  });
});

describe('favoriteController - unFavorite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should remove a favorite for the authenticated user', async () => {
    const response = await request(app).delete('/favorites').send({ movieId: 42 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Favori supprimé');

    expect(removeFavorite).toHaveBeenCalledWith(2, 42);
  });
});

describe('favoriteController - getAllFavoritesByUser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return favorites for the authenticated user', async () => {
    const favorites = [
      { id: 42, title: 'Test Movie' },
      { id: 43, title: 'Another Movie' },
    ];

    findAllFavoriteByUser.mockResolvedValue([favorites, []]);

    const response = await request(app).get('/favorites');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(favorites);
    expect(findAllFavoriteByUser).toHaveBeenCalledWith(2);
  });
});

describe('favoriteController - isFavorite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when the movie is a favorite', async () => {
    isFavorite.mockResolvedValue([[{ 1: 1 }], []]);

    const response = await request(app).get('/favorites/42');

    expect(response.status).toBe(200);
    expect(response.body.isFavorite).toBe(true);
    expect(isFavorite).toHaveBeenCalledWith(2, '42');
  });
});
