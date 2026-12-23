import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Live PostgreSQL APIs & JWT Auth (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let chefToken: string;
  let userToken: string;
  let foodieId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Authenticate seeded accounts via real bcrypt + JWT POST /auth/login
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'admin', password: 'Pa$$w0rd' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    const chefLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'cheflan', password: 'Pa$$w0rd' })
      .expect(200);
    chefToken = chefLogin.body.accessToken;

    const userLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'foodieminh', password: 'Pa$$w0rd' })
      .expect(200);
    userToken = userLogin.body.accessToken;
    foodieId = userLogin.body.user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('Auth endpoints validate credentials, issue JWT, and protect /auth/me', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'foodieminh', password: 'WrongPassword' })
      .expect(401);

    await request(app.getHttpServer()).get('/auth/me').expect(401);

    const meRes = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(meRes.body.username).toBe('foodieminh');
    expect('passwordHash' in meRes.body).toBe(false);
  });

  it('Guest can browse PUBLISHED recipes, categories, tags, and reviews without logging in', async () => {
    const catRes = await request(app.getHttpServer()).get('/categories').expect(200);
    expect(catRes.body.length).toBeGreaterThanOrEqual(5);
    expect(catRes.body.some((c: { slug: string }) => c.slug === 'vegan')).toBe(true);

    const tagRes = await request(app.getHttpServer()).get('/tags').expect(200);
    expect(tagRes.body.length).toBeGreaterThanOrEqual(6);

    // Guests only see PUBLISHED recipes (DRAFT bun-cha-ha-noi is excluded)
    const guestRecipes = await request(app.getHttpServer()).get('/recipes').expect(200);
    expect(guestRecipes.body.length).toBeGreaterThanOrEqual(2);
    expect(
      guestRecipes.body.every((r: { status: string }) => r.status === 'PUBLISHED'),
    ).toBe(true);

    const searchRes = await request(app.getHttpServer())
      .get('/recipes/search?category=vegan')
      .expect(200);
    expect(searchRes.body.total).toBeGreaterThanOrEqual(1);
    expect(
      searchRes.body.items.some((r: { slug: string }) => r.slug === 'goi-ngo-sen-chay'),
    ).toBe(true);

    const topRes = await request(app.getHttpServer()).get('/recipes/top?limit=5').expect(200);
    expect(topRes.body.length).toBeGreaterThanOrEqual(2);

    const slugRes = await request(app.getHttpServer())
      .get('/recipes/slug/pho-bo-ha-noi')
      .expect(200);
    expect(slugRes.body.title).toBe('Phở Bò Hà Nội');
    expect(slugRes.body.ingredients.length).toBeGreaterThanOrEqual(4);
    expect(slugRes.body.steps.length).toBeGreaterThanOrEqual(3);

    // Guest cannot view DRAFT recipe by slug
    await request(app.getHttpServer()).get('/recipes/slug/bun-cha-ha-noi').expect(404);

    // Guest can read visible reviews and rating summary (with authorName enriched)
    const reviewsRes = await request(app.getHttpServer())
      .get(`/reviews/recipe/${slugRes.body.id}`)
      .expect(200);
    expect(reviewsRes.body.length).toBeGreaterThanOrEqual(1);
    expect(reviewsRes.body[0].authorName).toBeTruthy();

    const summaryRes = await request(app.getHttpServer())
      .get(`/reviews/recipe/${slugRes.body.id}/summary`)
      .expect(200);
    expect(summaryRes.body.totalReviews).toBeGreaterThanOrEqual(1);
  });

  it('Enforces 401 for Guests and 403 for insufficient roles across protected endpoints', async () => {
    // Guest rejected on protected endpoints
    await request(app.getHttpServer()).get('/users').expect(401);
    await request(app.getHttpServer()).get(`/bookmarks/user/${foodieId}`).expect(401);
    await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'Unauthorized Cat' })
      .expect(401);

    // USER rejected on ADMIN/CHEF endpoints
    await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'User Cat' })
      .expect(403);

    // CHEF rejected on ADMIN-only endpoints, but can see DRAFT recipes
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${chefToken}`)
      .send({ name: 'Chef Cat' })
      .expect(403);

    const chefRecipes = await request(app.getHttpServer())
      .get('/recipes')
      .set('Authorization', `Bearer ${chefToken}`)
      .expect(200);
    expect(chefRecipes.body.length).toBeGreaterThanOrEqual(3);
  });

  it('Authenticated USER can access own bookmarks & notifications', async () => {
    const bookmarksRes = await request(app.getHttpServer())
      .get(`/bookmarks/user/${foodieId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(bookmarksRes.body.length).toBeGreaterThanOrEqual(1);

    const notifRes = await request(app.getHttpServer())
      .get(`/notifications/user/${foodieId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(notifRes.body.length).toBeGreaterThanOrEqual(2);

    const unreadRes = await request(app.getHttpServer())
      .get(`/notifications/user/${foodieId}/unread-count`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(unreadRes.body.unreadCount).toBeGreaterThanOrEqual(0);
  });

  it('ADMIN can list users, manage categories/tags, and manage recipe ingredients & steps', async () => {
    const usersRes = await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(usersRes.body.length).toBeGreaterThanOrEqual(3);
    expect('passwordHash' in usersRes.body[0]).toBe(false);

    // Categories CRUD
    const createCat = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Temp Category', description: 'Temporary test category' })
      .expect(201);
    const catId: string = createCat.body.id;

    await request(app.getHttpServer())
      .patch(`/categories/${catId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Updated Category' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/categories/${catId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    // Tags CRUD
    const createTag = await request(app.getHttpServer())
      .post('/tags')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Món Tết E2E' })
      .expect(201);
    await request(app.getHttpServer())
      .delete(`/tags/${createTag.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    // RecipeIngredient & RecipeStep sub-APIs + reorder
    const phoRes = await request(app.getHttpServer())
      .get('/recipes/slug/pho-bo-ha-noi')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const recipeId: string = phoRes.body.id;
    const initialIngredientsCount = phoRes.body.ingredients.length;
    const initialStepsCount = phoRes.body.steps.length;

    const addIngRes = await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/ingredients`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Hành lá E2E', amount: 50, unit: 'g' })
      .expect(201);
    const addedIngId: string = addIngRes.body.id;

    await request(app.getHttpServer())
      .patch(`/recipes/${recipeId}/ingredients/${addedIngId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 80 })
      .expect(200);

    const afterAddIng = await request(app.getHttpServer()).get(`/recipes/${recipeId}`).expect(200);
    expect(afterAddIng.body.ingredients.length).toBe(initialIngredientsCount + 1);

    await request(app.getHttpServer())
      .delete(`/recipes/${recipeId}/ingredients/${addedIngId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    const addStepRes = await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/steps`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ instruction: 'Bước thử nghiệm E2E' })
      .expect(201);
    const addedStepId: string = addStepRes.body.id;
    expect(addStepRes.body.stepNumber).toBe(initialStepsCount + 1);

    const stepsRes = await request(app.getHttpServer())
      .get(`/recipes/${recipeId}/steps`)
      .expect(200);
    const originalOrder: string[] = stepsRes.body.map((s: { id: string }) => s.id);
    const reversedOrder = [...originalOrder].reverse();

    const reorderedRes = await request(app.getHttpServer())
      .patch(`/recipes/${recipeId}/steps/reorder`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stepIds: reversedOrder })
      .expect(200);
    expect(reorderedRes.body[0].id).toBe(addedStepId);

    // Restore original order & clean up
    await request(app.getHttpServer())
      .patch(`/recipes/${recipeId}/steps/reorder`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stepIds: originalOrder })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/recipes/${recipeId}/steps/${addedStepId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });

  it('Google OAuth rejects invalid idToken and Cloudinary uploads/deletes real image', async () => {
    await request(app.getHttpServer())
      .post('/auth/google')
      .send({ idToken: 'invalid-google-token' })
      .expect(401);

    // 1x1 transparent PNG
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    );

    // Regular USER cannot upload to recipes folder
    await request(app.getHttpServer())
      .post('/media/upload?folder=recipes')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('file', tinyPng, { filename: 'tiny.png', contentType: 'image/png' })
      .expect(403);

    // ADMIN uploads real PNG to Cloudinary and immediately deletes it
    const uploadRes = await request(app.getHttpServer())
      .post('/media/upload?folder=recipes')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', tinyPng, { filename: 'tiny-e2e.png', contentType: 'image/png' })
      .expect(201);

    expect(uploadRes.body.url).toMatch(/^https:\/\/res\.cloudinary\.com\//);
    expect(uploadRes.body.publicId).toContain('recipes/');

    await request(app.getHttpServer())
      .delete('/media')
      .query({ publicId: uploadRes.body.publicId })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });

  it('Batch 3 APIs: Author info + authorId filter, Ingredient Dictionary CRUD + accent-insensitive search, and Analytics Dashboard', async () => {
    // 2.2 Recipe detail returns enriched author summary & search supports authorId filter
    const phoRes = await request(app.getHttpServer())
      .get('/recipes/slug/pho-bo-ha-noi?incrementView=false')
      .expect(200);
    expect(phoRes.body.author).toBeTruthy();
    expect(phoRes.body.author.username).toBe('admin');

    const byAuthorRes = await request(app.getHttpServer())
      .get(`/recipes/search?authorId=${phoRes.body.author.id}`)
      .expect(200);
    expect(byAuthorRes.body.total).toBeGreaterThanOrEqual(1);

    // 2.4 Ingredient Dictionary public list, accent-insensitive search, and Admin CRUD
    const dictRes = await request(app.getHttpServer()).get('/ingredients?q=dau%20hu').expect(200);
    expect(dictRes.body.some((i: { slug: string }) => i.slug === 'dau-hu-non')).toBe(true);

    const createdIng = await request(app.getHttpServer())
      .post('/ingredients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Húng quế E2E', category: 'Rau củ & Thảo mộc', defaultUnit: 'nhánh' })
      .expect(201);
    expect(createdIng.body.slug).toBe('hung-que-e2e');

    const updatedIng = await request(app.getHttpServer())
      .patch(`/ingredients/${createdIng.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ defaultUnit: 'g' })
      .expect(200);
    expect(updatedIng.body.defaultUnit).toBe('g');

    await request(app.getHttpServer())
      .delete(`/ingredients/${createdIng.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    // 2.5 Analytics Dashboard enforces roles & returns live metrics
    await request(app.getHttpServer())
      .get('/analytics/dashboard?range=7d')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    const dashRes = await request(app.getHttpServer())
      .get('/analytics/dashboard?range=30d')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(dashRes.body.range).toBe('30d');
    expect(Array.isArray(dashRes.body.topViewed)).toBe(true);
    expect(Array.isArray(dashRes.body.topBookmarked)).toBe(true);
    expect(dashRes.body.aiUsage.dailySeries.length).toBe(14);
  });
});
