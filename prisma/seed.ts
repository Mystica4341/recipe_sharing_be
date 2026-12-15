import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  NotificationType,
  PrismaClient,
  RecipeDifficulty,
  RecipeStatus,
  ReviewStatus,
  UserRole,
  UserStatus,
} from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const SEED_DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD ?? 'Pa$$w0rd';

async function main(): Promise<void> {
  console.log('🌱 Starting database seed...');

  const defaultPasswordHash = await bcrypt.hash(SEED_DEFAULT_PASSWORD, 10);

  // 1. Seed Users (Admin, Chef, Regular User — default password: Pa$$w0rd)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@recipesharing.dev' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'admin@recipesharing.dev',
      username: 'admin',
      passwordHash: defaultPasswordHash,
      displayName: 'Admin Chef',
      avatarUrl: 'https://res.cloudinary.com/demo/image/upload/v1/avatars/admin.jpg',
      bio: 'System Administrator & Chief Recipe Curator',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const chef = await prisma.user.upsert({
    where: { email: 'chef.lan@recipesharing.dev' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'chef.lan@recipesharing.dev',
      username: 'cheflan',
      passwordHash: defaultPasswordHash,
      displayName: 'Bếp Trưởng Lan',
      avatarUrl: 'https://res.cloudinary.com/demo/image/upload/v1/avatars/chef-lan.jpg',
      bio: 'Chuyên ẩm thực Việt Nam truyền thống 3 miền',
      role: UserRole.CHEF,
      status: UserStatus.ACTIVE,
    },
  });

  const foodie = await prisma.user.upsert({
    where: { email: 'foodie.minh@recipesharing.dev' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'foodie.minh@recipesharing.dev',
      username: 'foodieminh',
      passwordHash: defaultPasswordHash,
      displayName: 'Minh Foodie',
      avatarUrl: 'https://res.cloudinary.com/demo/image/upload/v1/avatars/minh.jpg',
      bio: 'Yêu nấu ăn tại nhà vào cuối tuần',
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    },
  });

  // 2. Seed Categories
  const categoryData = [
    { name: 'Soup', slug: 'soup', description: 'Warm broths, noodle soups, and stews' },
    { name: 'Vegan', slug: 'vegan', description: '100% plant-based and vegetarian-friendly dishes' },
    { name: 'Grilled', slug: 'grilled', description: 'Charcoal-grilled and roasted specialties' },
    { name: 'Stir-Fry', slug: 'stir-fry', description: 'Quick high-heat wok dishes' },
    { name: 'Dessert', slug: 'dessert', description: 'Sweet treats, cakes, and chè' },
  ];

  for (const category of categoryData) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  // 3. Seed Tags
  const tagData = [
    { name: 'Traditional', slug: 'traditional' },
    { name: 'Beef', slug: 'beef' },
    { name: 'Healthy', slug: 'healthy' },
    { name: 'Quick', slug: 'quick' },
    { name: 'Breakfast', slug: 'breakfast' },
    { name: 'Street Food', slug: 'street-food' },
  ];

  for (const tag of tagData) {
    await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: {},
      create: tag,
    });
  }

  // 4. Seed Recipes with structured Ingredients & Steps
  const phoRecipe = await prisma.recipe.upsert({
    where: { slug: 'pho-bo-ha-noi' },
    update: {},
    create: {
      title: 'Phở Bò Hà Nội',
      slug: 'pho-bo-ha-noi',
      description:
        'Món phở bò truyền thống chuẩn vị Hà Nội với nước dùng ninh xương thanh ngọt, thơm mùi quế hồi gừng nướng.',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/v1/recipes/pho-bo.jpg',
      videoUrl: 'https://www.youtube.com/watch?v=pho-bo-ha-noi-demo',
      cookingTimeMinutes: 60,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 4,
      region: 'Northern Vietnam',
      status: RecipeStatus.PUBLISHED,
      viewCount: 128,
      authorId: admin.id,
      categories: { connect: [{ slug: 'soup' }] },
      tags: { connect: [{ slug: 'traditional' }, { slug: 'beef' }, { slug: 'breakfast' }] },
      ingredients: {
        create: [
          { name: 'Bánh phở tươi', amount: 500, unit: 'g' },
          { name: 'Thịt bò tái / nạm', amount: 350, unit: 'g' },
          { name: 'Xương ống bò', amount: 1, unit: 'kg' },
          { name: 'Gừng, hành tây, quế, hồi, thảo quả', amount: 1, unit: 'gói' },
        ],
      },
      steps: {
        create: [
          {
            stepNumber: 1,
            instruction: 'Chần sơ xương ống bò qua nước sôi 5 phút rồi rửa sạch để nước dùng trong.',
            imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/recipes/pho-step-1.jpg',
          },
          {
            stepNumber: 2,
            instruction:
              'Nướng thơm hành tây, gừng và rang quế hồi, sau đó cho vào nồi ninh cùng xương ở lửa nhỏ.',
          },
          {
            stepNumber: 3,
            instruction:
              'Trần bánh phở, xếp thịt bò thái mỏng cùng hành lá, rau mùi lên trên rồi chan nước dùng sôi.',
          },
        ],
      },
    },
  });

  const veganSaladRecipe = await prisma.recipe.upsert({
    where: { slug: 'goi-ngo-sen-chay' },
    update: {},
    create: {
      title: 'Gỏi Ngó Sen Chay',
      slug: 'goi-ngo-sen-chay',
      description:
        'Món gỏi chay giòn mát, chua ngọt hài hòa với ngó sen, đậu hũ chiên giòn và đậu phộng rang thơm bùi.',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/v1/recipes/goi-ngo-sen.jpg',
      cookingTimeMinutes: 20,
      difficulty: RecipeDifficulty.EASY,
      servings: 2,
      region: 'Southern Vietnam',
      status: RecipeStatus.PUBLISHED,
      viewCount: 85,
      authorId: admin.id,
      categories: { connect: [{ slug: 'vegan' }] },
      tags: { connect: [{ slug: 'healthy' }, { slug: 'quick' }] },
      ingredients: {
        create: [
          { name: 'Ngó sen tươi', amount: 250, unit: 'g' },
          { name: 'Đậu hũ chiên vàng', amount: 150, unit: 'g' },
          { name: 'Cà rốt bào sợi', amount: 100, unit: 'g' },
          { name: 'Đậu phộng rang giã dập', amount: 40, unit: 'g' },
        ],
      },
      steps: {
        create: [
          {
            stepNumber: 1,
            instruction: 'Rửa sạch ngó sen, chẻ đôi và ngâm nước pha chút nước cốt chanh để giữ độ trắng giòn.',
          },
          {
            stepNumber: 2,
            instruction: 'Pha nước trộn gỏi chay gồm nước mắm chay, đường, nước cốt chanh và ớt băm.',
          },
          {
            stepNumber: 3,
            instruction: 'Trộn đều ngó sen, cà rốt, đậu hũ cùng nước trộn, rắc rau răm và đậu phộng rang trước khi dùng.',
          },
        ],
      },
    },
  });

  await prisma.recipe.upsert({
    where: { slug: 'bun-cha-ha-noi' },
    update: {},
    create: {
      title: 'Bún Chả Hà Nội',
      slug: 'bun-cha-ha-noi',
      description:
        'Thịt ba chỉ và chả băm nướng thơm lừng, ăn kèm bún tươi, rau sống và nước chấm đu đủ xanh chua ngọt.',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/v1/recipes/bun-cha.jpg',
      cookingTimeMinutes: 45,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 4,
      region: 'Northern Vietnam',
      status: RecipeStatus.DRAFT,
      viewCount: 0,
      authorId: chef.id,
      categories: { connect: [{ slug: 'grilled' }] },
      tags: { connect: [{ slug: 'traditional' }, { slug: 'street-food' }] },
      ingredients: {
        create: [
          { name: 'Thịt ba chỉ heo', amount: 400, unit: 'g' },
          { name: 'Thịt nạc vai xay', amount: 300, unit: 'g' },
          { name: 'Bún tươi', amount: 500, unit: 'g' },
        ],
      },
      steps: {
        create: [
          { stepNumber: 1, instruction: 'Ướp thịt với nước mắm, hành tỏi băm, tiêu, mật ong trong 1 tiếng.' },
          { stepNumber: 2, instruction: 'Nướng thịt trên than hoa hoặc nồi chiên không dầu 180°C đến khi xém cạnh.' },
          { stepNumber: 3, instruction: 'Pha nước chấm chua ngọt kèm dưa góp đu đủ cà rốt và dọn ra cùng bún.' },
        ],
      },
    },
  });

  // 5. Seed Bookmark
  await prisma.bookmark.upsert({
    where: {
      userId_recipeId: {
        userId: foodie.id,
        recipeId: phoRecipe.id,
      },
    },
    update: {},
    create: {
      userId: foodie.id,
      recipeId: phoRecipe.id,
      note: 'Nướng thêm gừng và hành tím để nước dùng dậy mùi hơn',
    },
  });

  // 6. Seed Reviews
  await prisma.review.upsert({
    where: {
      userId_recipeId: {
        userId: foodie.id,
        recipeId: phoRecipe.id,
      },
    },
    update: {},
    create: {
      userId: foodie.id,
      recipeId: phoRecipe.id,
      rating: 5,
      comment: 'Công thức chi tiết, nấu ra nước dùng rất trong và thơm!',
      status: ReviewStatus.VISIBLE,
    },
  });

  await prisma.review.upsert({
    where: {
      userId_recipeId: {
        userId: foodie.id,
        recipeId: veganSaladRecipe.id,
      },
    },
    update: {},
    create: {
      userId: foodie.id,
      recipeId: veganSaladRecipe.id,
      rating: 4,
      comment: 'Món chay rất dễ làm, ngó sen giòn ngon.',
      status: ReviewStatus.VISIBLE,
    },
  });

  // 7. Seed Notifications (only if user has no notifications yet)
  const existingNotifications = await prisma.notification.count({
    where: { userId: foodie.id },
  });
  if (existingNotifications === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: foodie.id,
          type: NotificationType.RECIPE_PUBLISHED,
          title: 'Công thức mới: Phở Bò Hà Nội',
          message: 'Khám phá ngay công thức Phở Bò Hà Nội chuẩn vị truyền thống!',
          referenceId: phoRecipe.id,
          isRead: false,
        },
        {
          userId: foodie.id,
          type: NotificationType.SYSTEM_ANNOUNCEMENT,
          title: 'Chào mừng đến với Recipe Sharing Platform!',
          message: 'Lưu các món yêu thích vào sổ tay và thử hỏi Trợ lý Đầu bếp AI khi vào bếp nhé.',
          isRead: false,
        },
      ],
    });
  }

  // 8. Seed AI Token Log (sample for Admin Dashboard)
  const existingLogs = await prisma.aiTokenLog.count();
  if (existingLogs === 0) {
    await prisma.aiTokenLog.create({
      data: {
        userId: foodie.id,
        recipeId: phoRecipe.id,
        model: 'gemini-2.5-flash',
        promptTokens: 320,
        completionTokens: 180,
        totalTokens: 500,
      },
    });
  }

  console.log('✅ Database seed completed successfully!');
  console.log(`   - Users: ${admin.username} (ADMIN), ${chef.username} (CHEF), ${foodie.username} (USER)`);
  console.log(`   - Categories: ${categoryData.length}, Tags: ${tagData.length}`);
  console.log('   - Recipes: 3 (2 PUBLISHED, 1 DRAFT), Bookmarks: 1, Reviews: 2, Notifications: 2');
}

main()
  .catch((error) => {
    console.error('❌ Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
