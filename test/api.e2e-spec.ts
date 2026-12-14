import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Live PostgreSQL APIs (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /categories returns seeded categories from PostgreSQL', async () => {
    const res = await request(app.getHttpServer()).get('/categories').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(5);
    expect(res.body.some((c: { slug: string }) => c.slug === 'soup')).toBe(true);
    expect(res.body.some((c: { slug: string }) => c.slug === 'vegan')).toBe(true);
  });

  it('GET /users returns seeded users without exposing passwordHash', async () => {
    const res = await request(app.getHttpServer()).get('/users').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    expect(res.body.some((u: { username: string }) => u.username === 'admin')).toBe(true);
    expect('passwordHash' in res.body[0]).toBe(false);
  });

  it('GET /recipes, /recipes/search, /recipes/top, and /recipes/slug/:slug return seeded recipes', async () => {
    const allRes = await request(app.getHttpServer()).get('/recipes').expect(200);
    expect(allRes.body.length).toBeGreaterThanOrEqual(3);

    const searchRes = await request(app.getHttpServer())
      .get('/recipes/search?category=vegan&status=PUBLISHED')
      .expect(200);
    expect(searchRes.body.total).toBeGreaterThanOrEqual(1);
    expect(searchRes.body.items[0].slug).toBe('goi-ngo-sen-chay');

    const topRes = await request(app.getHttpServer()).get('/recipes/top?limit=5').expect(200);
    expect(topRes.body.length).toBeGreaterThanOrEqual(2);
    expect(topRes.body[0].slug).toBe('pho-bo-ha-noi');

    const slugRes = await request(app.getHttpServer())
      .get('/recipes/slug/pho-bo-ha-noi?onlyPublished=true')
      .expect(200);
    expect(slugRes.body.title).toBe('Phở Bò Hà Nội');
    expect(slugRes.body.ingredients.length).toBeGreaterThanOrEqual(4);
    expect(slugRes.body.steps.length).toBeGreaterThanOrEqual(3);
  });

  it('GET /bookmarks, /reviews, and /notifications return seeded interactions from PostgreSQL', async () => {
    const usersRes = await request(app.getHttpServer()).get('/users').expect(200);
    const foodie = usersRes.body.find((u: { username: string }) => u.username === 'foodieminh');
    expect(foodie).toBeDefined();

    const phoRes = await request(app.getHttpServer())
      .get('/recipes/slug/pho-bo-ha-noi')
      .expect(200);
    const pho = phoRes.body;

    const bookmarksRes = await request(app.getHttpServer())
      .get(`/bookmarks/user/${foodie.id}`)
      .expect(200);
    expect(bookmarksRes.body.length).toBeGreaterThanOrEqual(1);

    const reviewsRes = await request(app.getHttpServer())
      .get(`/reviews/recipe/${pho.id}`)
      .expect(200);
    expect(reviewsRes.body.length).toBeGreaterThanOrEqual(1);

    const summaryRes = await request(app.getHttpServer())
      .get(`/reviews/recipe/${pho.id}/summary`)
      .expect(200);
    expect(summaryRes.body.totalReviews).toBeGreaterThanOrEqual(1);
    expect(summaryRes.body.averageRating).toBeGreaterThan(0);

    const notifRes = await request(app.getHttpServer())
      .get(`/notifications/user/${foodie.id}`)
      .expect(200);
    expect(notifRes.body.length).toBeGreaterThanOrEqual(2);

    const unreadRes = await request(app.getHttpServer())
      .get(`/notifications/user/${foodie.id}/unread-count`)
      .expect(200);
    expect(unreadRes.body.unreadCount).toBeGreaterThanOrEqual(2);
  });

  it('POST / PATCH / DELETE /categories works end-to-end against PostgreSQL', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'E2E Temp Category', description: 'Temporary test category' })
      .expect(201);

    const createdId = createRes.body.id;
    expect(createRes.body.slug).toBe('e2e-temp-category');

    const updateRes = await request(app.getHttpServer())
      .patch(`/categories/${createdId}`)
      .send({ name: 'E2E Updated Category' })
      .expect(200);
    expect(updateRes.body.slug).toBe('e2e-updated-category');

    await request(app.getHttpServer()).delete(`/categories/${createdId}`).expect(204);
    await request(app.getHttpServer()).get(`/categories/${createdId}`).expect(404);
  });
});
