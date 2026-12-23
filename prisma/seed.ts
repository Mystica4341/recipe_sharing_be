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
    { name: 'Pasta', slug: 'pasta', description: 'Italian pastas, pizzas, and baked classics' },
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
    { name: 'Seafood', slug: 'seafood' },
    { name: 'Spicy', slug: 'spicy' },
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
    update: {
      thumbnailUrl:
        'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=1200&q=85',
      videoUrl: null,
    },
    create: {
      title: 'Phở Bò Hà Nội',
      slug: 'pho-bo-ha-noi',
      description:
        'Món phở bò truyền thống chuẩn vị Hà Nội với nước dùng ninh xương thanh ngọt, thơm mùi quế hồi gừng nướng.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=1200&q=85',
      videoUrl: null,
      cookingTimeMinutes: 60,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 4,
      region: 'Northern Vietnam',
      status: RecipeStatus.PUBLISHED,
      viewCount: 248,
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
    update: {
      thumbnailUrl:
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',
    },
    create: {
      title: 'Gỏi Ngó Sen Chay',
      slug: 'goi-ngo-sen-chay',
      description:
        'Món gỏi chay giòn mát, chua ngọt hài hòa với ngó sen, đậu hũ chiên giòn và đậu phộng rang thơm bùi.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',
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
    update: {
      thumbnailUrl:
        'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=1200&q=85',
    },
    create: {
      title: 'Bún Chả Hà Nội',
      slug: 'bun-cha-ha-noi',
      description:
        'Thịt ba chỉ và chả băm nướng thơm lừng, ăn kèm bún tươi, rau sống và nước chấm đu đủ xanh chua ngọt.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=1200&q=85',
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

  // 4b. Seed 10 World-Famous Recipes from Asia to Europe
  const internationalRecipes = [
    {
      title: 'Ramen Tonkotsu Nhật Bản',
      slug: 'ramen-tonkotsu-nhat-ban',
      description:
        'Tô mì Ramen chuẩn vị Fukuoka với nước dùng xương heo hầm béo ngậy trắng đục, thịt xá xíu Chashu mềm tan và trứng lòng đào ngâm tương.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 90,
      difficulty: RecipeDifficulty.HARD,
      servings: 4,
      region: 'Asian',
      viewCount: 142,
      authorId: chef.id,
      categories: ['soup'],
      tags: ['traditional', 'street-food'],
      ingredients: [
        { name: 'Mì Ramen tươi Nhật Bản', amount: 400, unit: 'g' },
        { name: 'Xương ống heo', amount: 1.5, unit: 'kg' },
        { name: 'Thịt ba chỉ cuộn (Chashu)', amount: 500, unit: 'g' },
        { name: 'Trứng gà lòng đào ngâm tương', amount: 4, unit: 'quả' },
        { name: 'Nước tương Shoyu & rượu Mirin', amount: 80, unit: 'ml' },
        { name: 'Rong biển Nori, măng khô, hành boa-rô', amount: 1, unit: 'phần' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Chần xương ống heo 10 phút, rửa sạch cặn rồi ninh sôi mạnh cùng hành tây, gừng và tỏi để tạo nước dùng trắng sữa đặc trưng.',
        },
        {
          stepNumber: 2,
          instruction: 'Cuộn tròn thịt ba chỉ, áp chảo vàng mặt rồi om nhỏ lửa với nước tương Shoyu, rượu Mirin và đường trong 60 phút để làm Chashu.',
        },
        {
          stepNumber: 3,
          instruction: 'Luộc trứng 6 phút 30 giây, ngâm nước đá, bóc vỏ rồi ướp trong nước sốt Chashu ít nhất 4 tiếng.',
        },
        {
          stepNumber: 4,
          instruction: 'Trụng mì Ramen chín vừa, cho nước sốt Tare vào đáy tô, chan nước dùng nóng, xếp Chashu, trứng lòng đào cắt đôi, hành lá và rong biển Nori lên trên.',
        },
      ],
    },
    {
      title: 'Pad Thai Tôm Xào Chuẩn Vị Thái',
      slug: 'pad-thai-tom-chuan-vi-thai',
      description:
        'Hủ tiếu xào đường phố trứ danh của Bangkok với sợi phở dai mềm quyện sốt me chua ngọt, tôm tươi giòn, đậu phộng rang và chanh tươi.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 25,
      difficulty: RecipeDifficulty.EASY,
      servings: 2,
      region: 'Asian',
      viewCount: 118,
      authorId: chef.id,
      categories: ['stir-fry'],
      tags: ['street-food', 'quick', 'seafood'],
      ingredients: [
        { name: 'Hủ tiếu khô sợi dẹt (bánh phở Thái)', amount: 200, unit: 'g' },
        { name: 'Tôm sú tươi bóc vỏ', amount: 200, unit: 'g' },
        { name: 'Đậu hũ chiên cắt hạt lựu', amount: 100, unit: 'g' },
        { name: 'Trứng gà', amount: 2, unit: 'quả' },
        { name: 'Nước cốt me, nước mắm, đường thốt nốt', amount: 90, unit: 'ml' },
        { name: 'Giá đỗ, hẹ tươi, đậu phộng rang', amount: 100, unit: 'g' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Ngâm hủ tiếu khô trong nước ấm 15 phút cho mềm dẻo (không ngâm quá nhũn), vớt ra để ráo.',
        },
        {
          stepNumber: 2,
          instruction: 'Pha sốt Pad Thai theo tỷ lệ cân bằng giữa nước cốt me chua, đường thốt nốt ngọt thanh và nước mắm ngon.',
        },
        {
          stepNumber: 3,
          instruction: 'Xào thơm tỏi băm với tôm và đậu hũ trên lửa lớn, gạt sang một bên rồi đập trứng vào đánh tơi.',
        },
        {
          stepNumber: 4,
          instruction: 'Cho hủ tiếu và sốt me vào đảo nhanh tay đến khi sợi thấm đều, thêm giá đỗ, hẹ tươi rồi dọn kèm đậu phộng giã và chanh.',
        },
      ],
    },
    {
      title: 'Cơm Trộn Bibimbap Hàn Quốc',
      slug: 'com-tron-bibimbap-han-quoc',
      description:
        'Bát cơm trộn ngũ sắc đầy dinh dưỡng của xứ sở kim chi với thịt bò xào đậm đà, rau củ áp chảo, trứng ốp la lòng đào và tương ớt Gochujang.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 35,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 2,
      region: 'Asian',
      viewCount: 109,
      authorId: chef.id,
      categories: ['stir-fry'],
      tags: ['healthy', 'beef', 'spicy'],
      ingredients: [
        { name: 'Cơm trắng dẻo nóng', amount: 2, unit: 'chén' },
        { name: 'Thịt bò thăn thái mỏng', amount: 200, unit: 'g' },
        { name: 'Cải bó xôi, cà rốt, bí ngòi, nấm đông cô', amount: 300, unit: 'g' },
        { name: 'Trứng gà ốp la lòng đào', amount: 2, unit: 'quả' },
        { name: 'Tương ớt Hàn Quốc Gochujang', amount: 3, unit: 'muỗng canh' },
        { name: 'Dầu mè rang & mè trắng', amount: 2, unit: 'muỗng canh' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Ướp thịt bò với nước tương, tỏi băm, đường và dầu mè 15 phút rồi xào nhanh trên lửa lớn cho mềm ngọt.',
        },
        {
          stepNumber: 2,
          instruction: 'Chần sơ cải bó xôi trộn dầu mè; thái sợi cà rốt, bí ngòi, nấm đông cô và xào riêng từng loại để giữ màu sắc tươi đẹp.',
        },
        {
          stepNumber: 3,
          instruction: 'Pha sốt trộn từ tương ớt Gochujang, mật ong, dầu mè và một chút nước ấm cho sánh mượt.',
        },
        {
          stepNumber: 4,
          instruction: 'Cho cơm nóng vào tô, xếp các loại rau củ và thịt bò xung quanh, đặt trứng ốp la ở giữa, rắc mè rang và trộn đều cùng sốt khi thưởng thức.',
        },
      ],
    },
    {
      title: 'Cơm Tấm Sườn Nướng Sài Gòn',
      slug: 'com-tam-suon-nuong-sai-gon',
      description:
        'Đĩa cơm tấm trứ danh Nam Bộ với sườn cốt lết ướp mật ong sả tỏi nướng thơm lừng, mỡ hành béo ngậy, đồ chua và nước mắm kẹo.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1758157836016-3f3fbc5bf796?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 50,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 3,
      region: 'Southern Vietnam',
      viewCount: 134,
      authorId: admin.id,
      categories: ['grilled'],
      tags: ['traditional', 'street-food', 'breakfast'],
      ingredients: [
        { name: 'Sườn cốt lết heo', amount: 500, unit: 'g' },
        { name: 'Gạo tấm thơm', amount: 300, unit: 'g' },
        { name: 'Mật ong, sữa đặc, dầu hào, nước mắm', amount: 4, unit: 'muỗng canh' },
        { name: 'Sả băm, hành tím, tỏi băm', amount: 50, unit: 'g' },
        { name: 'Hành lá, dầu ăn (làm mỡ hành)', amount: 50, unit: 'g' },
        { name: 'Dưa leo, cà chua, đồ chua cà rốt củ cải', amount: 1, unit: 'phần' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Khứa nhẹ viền gân miếng sườn cốt lết và dần nhẹ mặt thịt để sườn không bị cong và thấm gia vị.',
        },
        {
          stepNumber: 2,
          instruction: 'Ướp sườn với nước cốt hành tỏi sả, sữa đặc, mật ong, dầu hào và nước mắm ít nhất 2 tiếng trong ngăn mát.',
        },
        {
          stepNumber: 3,
          instruction: 'Nướng sườn trên than hoa (hoặc lò nướng 190°C) và phết thêm nước sốt ướp để miếng sườn bóng đẹp, mềm mọng không khô.',
        },
        {
          stepNumber: 4,
          instruction: 'Nấu cơm tấm tơi hạt, rưới mỡ hành, xếp sườn nướng, đồ chua và dọn cùng chén nước mắm chua ngọt nấu kẹo.',
        },
      ],
    },
    {
      title: 'Đậu Hũ Sốt Tứ Xuyên Chay (Mapo Tofu)',
      slug: 'dau-hu-sot-tu-xuyen-chay',
      description:
        'Món đậu hũ non mềm mượt ôm trọn nước sốt cay tê đặc trưng của tiêu Tứ Xuyên và nấm hương băm, cực kỳ đưa cơm cho ngày ăn chay.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1780733528038-8d1d09f948a0?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 20,
      difficulty: RecipeDifficulty.EASY,
      servings: 2,
      region: 'Asian',
      viewCount: 79,
      authorId: chef.id,
      categories: ['vegan', 'stir-fry'],
      tags: ['healthy', 'quick', 'spicy'],
      ingredients: [
        { name: 'Đậu hũ non (đậu phụ lụa)', amount: 400, unit: 'g' },
        { name: 'Nấm hương tươi băm nhỏ', amount: 120, unit: 'g' },
        { name: 'Tương đậu cay Tứ Xuyên (Doubanjiang)', amount: 2, unit: 'muỗng canh' },
        { name: 'Tiêu hoa Tứ Xuyên rang giã nhỏ', amount: 1, unit: 'muỗng cà phê' },
        { name: 'Bột bắp pha loãng tạo độ sánh', amount: 1, unit: 'muỗng canh' },
        { name: 'Gừng, hành boa-rô, nước tương', amount: 1, unit: 'phần' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Cắt đậu hũ non thành khối vuông 2cm, chần nhẹ trong nước sôi có chút muối 2 phút để đậu chắc hơn, không bị nát khi đảo.',
        },
        {
          stepNumber: 2,
          instruction: 'Phi thơm gừng, hành boa-rô và nấm hương băm, sau đó cho tương đậu cay Doubanjiang vào đảo đến khi dậy màu đỏ đẹp.',
        },
        {
          stepNumber: 3,
          instruction: 'Thêm 200ml nước dùng rau củ, nước tương và thả nhẹ đậu hũ vào đun nhỏ lửa 5 phút cho thấm vị.',
        },
        {
          stepNumber: 4,
          instruction: 'Rưới từ từ nước bột bắp tạo độ sánh bóng, rắc tiêu Tứ Xuyên và hành lá lên trên rồi dùng nóng với cơm trắng.',
        },
      ],
    },
    {
      title: 'Mì Ý Spaghetti Carbonara Chuẩn Ý',
      slug: 'mi-y-spaghetti-carbonara',
      description:
        'Món mì Ý kinh điển thành Rome không cần kem tươi — độ béo mịn tuyệt hảo đến từ lòng đỏ trứng gà, phô mai Pecorino Romano và thịt má heo áp chảo giòn.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 20,
      difficulty: RecipeDifficulty.EASY,
      servings: 2,
      region: 'Western',
      viewCount: 156,
      authorId: admin.id,
      categories: ['pasta'],
      tags: ['traditional', 'quick'],
      ingredients: [
        { name: 'Mì Spaghetti khô', amount: 220, unit: 'g' },
        { name: 'Thịt ba chỉ xông khói (hoặc Guanciale)', amount: 120, unit: 'g' },
        { name: 'Lòng đỏ trứng gà tươi', amount: 3, unit: 'quả' },
        { name: 'Phô mai Parmesan / Pecorino bào mịn', amount: 60, unit: 'g' },
        { name: 'Tiêu đen xay thô', amount: 1, unit: 'muỗng cà phê' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Luộc mì Spaghetti trong nước sôi pha muối đến độ chín Al Dente (dai nhẹ ở lõi), giữ lại 1 chén nước luộc mì.',
        },
        {
          stepNumber: 2,
          instruction: 'Đánh đều lòng đỏ trứng gà với phô mai bào và nhiều tiêu đen xay thô thành hỗn hợp sệt mịn.',
        },
        {
          stepNumber: 3,
          instruction: 'Áp chảo thịt xông khói cắt miếng trên lửa vừa cho chảy mỡ và vàng giòn, sau đó tắt bếp để chảo nguội nhẹ.',
        },
        {
          stepNumber: 4,
          instruction: 'Cho mì nóng và 2–3 muỗng nước luộc mì vào chảo thịt, tắt bếp hoàn toàn rồi đổ hỗn hợp trứng phô mai vào trộn nhanh tay tạo lớp sốt bóng mịn không bị vón.',
        },
      ],
    },
    {
      title: 'Pizza Margherita Nướng Kiểu Napoli',
      slug: 'pizza-margherita-napoli',
      description:
        'Biểu tượng ẩm thực Ý với đế bánh giòn xốp phồng viền, sốt cà chua San Marzano tươi ngọt, phô mai Mozzarella kéo sợi và lá húng quế thơm nồng.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 45,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 4,
      region: 'Western',
      viewCount: 162,
      authorId: admin.id,
      categories: ['pasta', 'grilled'],
      tags: ['traditional', 'healthy'],
      ingredients: [
        { name: 'Bột mì số 13 (bột làm bánh mì / Tipo 00)', amount: 300, unit: 'g' },
        { name: 'Men nở khô instant', amount: 5, unit: 'g' },
        { name: 'Sốt cà chua nghiền nguyên chất', amount: 150, unit: 'g' },
        { name: 'Phô mai Mozzarella tươi', amount: 200, unit: 'g' },
        { name: 'Lá húng quế Tây tươi (Basil)', amount: 15, unit: 'lá' },
        { name: 'Dầu ô liu nguyên chất', amount: 2, unit: 'muỗng canh' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Trộn bột mì, men nở, muối, 190ml nước ấm và dầu ô liu; nhồi mịn 10 phút rồi ủ nở gấp đôi trong 60 phút.',
        },
        {
          stepNumber: 2,
          instruction: 'Làm nóng lò nướng ở nhiệt độ cao nhất (240–250°C) cùng khay nướng để đế bánh giòn rụm.',
        },
        {
          stepNumber: 3,
          instruction: 'Cán hoặc kéo bột thành hình tròn mỏng giữa, chừa viền dày, phết đều sốt cà chua và rải phô mai Mozzarella xé miếng.',
        },
        {
          stepNumber: 4,
          instruction: 'Nướng 8–10 phút đến khi viền bánh phồng xém vàng, lấy ra rắc lá húng quế tươi và rưới chút dầu ô liu lên trên.',
        },
      ],
    },
    {
      title: 'Bò Hầm Rượu Vang Đỏ (Boeuf Bourguignon)',
      slug: 'bo-ham-ruou-vang-boeuf-bourguignon',
      description:
        'Tuyệt phẩm ẩm thực cổ điển nước Pháp với bắp bò hầm chậm trong rượu vang đỏ Burgundy cùng nấm mỡ, cà rốt, hành tây và thảo mộc thơm nồng.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1740993382497-65dba6c7a689?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 120,
      difficulty: RecipeDifficulty.HARD,
      servings: 4,
      region: 'Western',
      viewCount: 112,
      authorId: admin.id,
      categories: ['soup'],
      tags: ['traditional', 'beef'],
      ingredients: [
        { name: 'Thịt bắp bò hoặc nạm bò cắt khối lớn', amount: 800, unit: 'g' },
        { name: 'Rượu vang đỏ khô (Pinot Noir / Cabernet)', amount: 400, unit: 'ml' },
        { name: 'Thịt ba chỉ xông khói', amount: 120, unit: 'g' },
        { name: 'Cà rốt, hành tây, nấm mỡ nâu', amount: 450, unit: 'g' },
        { name: 'Sốt cà chua cô đặc (Tomato Paste) & bột mì', amount: 2, unit: 'muỗng canh' },
        { name: 'Lá nguyệt quế, cỏ xạ hương (Thyme), bơ lạt', amount: 1, unit: 'bó' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Thấm khô thịt bò, ướp muối tiêu rồi áp chảo lửa lớn từng mẻ với bơ lạt đến khi các mặt xém nâu thơm.',
        },
        {
          stepNumber: 2,
          instruction: 'Xào thịt xông khói, cà rốt và hành tây trong chính nồi đó, thêm bột mì và sốt cà chua cô đặc đảo đều 2 phút.',
        },
        {
          stepNumber: 3,
          instruction: 'Đổ rượu vang đỏ, nước dùng bò và bó thảo mộc vào nồi, đậy nắp hầm nhỏ lửa 90 phút đến khi thịt bò mềm tan.',
        },
        {
          stepNumber: 4,
          instruction: 'Áp chảo riêng nấm mỡ với bơ cho vàng thơm rồi trút vào nồi hầm thêm 10 phút, dọn nóng kèm khoai tây nghiền hoặc bánh mì baguette.',
        },
      ],
    },
    {
      title: 'Cá Hồi Áp Chảo Sốt Bơ Chanh Tỏi',
      slug: 'ca-hoi-ap-chao-sot-bo-chanh-toi',
      description:
        'Phi lê cá hồi da giòn rụm bên ngoài, thịt hồng mềm mọng bên trong, rưới sốt bơ tỏi chanh vàng thơm béo chuẩn nhà hàng Âu chỉ trong 20 phút.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1574484284002-952d92456975?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 20,
      difficulty: RecipeDifficulty.EASY,
      servings: 2,
      region: 'Western',
      viewCount: 148,
      authorId: chef.id,
      categories: ['grilled'],
      tags: ['healthy', 'quick', 'seafood'],
      ingredients: [
        { name: 'Phi lê cá hồi Na Uy còn da', amount: 350, unit: 'g' },
        { name: 'Bơ lạt', amount: 40, unit: 'g' },
        { name: 'Tỏi băm & măng tây xanh', amount: 150, unit: 'g' },
        { name: 'Chanh vàng (nước cốt và vỏ bào)', amount: 1, unit: 'quả' },
        { name: 'Dầu ô liu, muối biển, tiêu đen, thì là tươi', amount: 1, unit: 'phần' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Thấm thật khô miếng cá hồi bằng khăn giấy, ướp đều muối biển và tiêu đen lên cả hai mặt.',
        },
        {
          stepNumber: 2,
          instruction: 'Làm nóng chảo với dầu ô liu, đặt mặt da cá xuống trước, ấn nhẹ 10 giây và áp chảo lửa vừa 4 phút đến khi da giòn vàng.',
        },
        {
          stepNumber: 3,
          instruction: 'Lật mặt cá, hạ nhỏ lửa, cho bơ lạt, tỏi đập dập và măng tây vào chảo, liên tục múc bơ nóng rưới lên mặt cá trong 2 phút.',
        },
        {
          stepNumber: 4,
          instruction: 'Vắt nước cốt chanh vàng và rắc thì là tươi vào sốt bơ, bày cá ra đĩa cùng măng tây áp chảo và rưới sốt lên trên.',
        },
      ],
    },
    {
      title: 'Bánh Tiramisu Cà Phê Ý Cổ Điển',
      slug: 'banh-tiramisu-ca-phe-y',
      description:
        'Món tráng miệng lừng danh nước Ý với lớp bánh quy Ladyfinger thấm đẫm cà phê Espresso và rượu Rum, xen kẽ kem phô mai Mascarpone mịn mượt phủ bột cacao đắng nhẹ.',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1782503708390-4e5fff098d57?auto=format&fit=crop&w=1200&q=85',
      cookingTimeMinutes: 40,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 6,
      region: 'Western',
      viewCount: 139,
      authorId: admin.id,
      categories: ['dessert'],
      tags: ['traditional'],
      ingredients: [
        { name: 'Phô mai Mascarpone Ý', amount: 250, unit: 'g' },
        { name: 'Whipping cream lạnh', amount: 200, unit: 'ml' },
        { name: 'Bánh quy sâm banh (Ladyfingers)', amount: 200, unit: 'g' },
        { name: 'Lòng đỏ trứng gà & đường cát mịn', amount: 3, unit: 'quả' },
        { name: 'Cà phê Espresso pha đậm (để nguội)', amount: 200, unit: 'ml' },
        { name: 'Bột cacao nguyên chất & rượu Rum', amount: 30, unit: 'g' },
      ],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Đánh bông lòng đỏ trứng với đường cách thủy nhẹ đến khi chuyển màu vàng nhạt, sánh mịn rồi để nguội.',
        },
        {
          stepNumber: 2,
          instruction: 'Đánh mềm phô mai Mascarpone, trộn nhẹ tay với hỗn hợp lòng đỏ và Whipping cream đánh bông mềm (kỹ thuật fold để kem tơi xốp).',
        },
        {
          stepNumber: 3,
          instruction: 'Pha cà phê Espresso nguội với 1 muỗng rượu Rum; nhúng nhanh từng chiếc bánh Ladyfinger (1–2 giây) rồi xếp lớp vào khuôn.',
        },
        {
          stepNumber: 4,
          instruction: 'Phết xen kẽ lớp bánh và lớp kem Mascarpone, để lạnh ít nhất 4 tiếng (hoặc qua đêm) và rây bột cacao nguyên chất phủ mặt trước khi thưởng thức.',
        },
      ],
    },
  ];

  for (const item of internationalRecipes) {
    await prisma.recipe.upsert({
      where: { slug: item.slug },
      update: {
        thumbnailUrl: item.thumbnailUrl,
      },
      create: {
        title: item.title,
        slug: item.slug,
        description: item.description,
        thumbnailUrl: item.thumbnailUrl,
        cookingTimeMinutes: item.cookingTimeMinutes,
        difficulty: item.difficulty,
        servings: item.servings,
        region: item.region,
        status: RecipeStatus.PUBLISHED,
        viewCount: item.viewCount,
        authorId: item.authorId,
        categories: { connect: item.categories.map((slug) => ({ slug })) },
        tags: { connect: item.tags.map((slug) => ({ slug })) },
        ingredients: { create: item.ingredients },
        steps: { create: item.steps },
      },
    });
  }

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

  // 9. Seed Master Ingredient Dictionary (~30 common culinary ingredients)
  const dictionaryItems = [
    // Thịt & Hải sản
    { name: 'Thịt bò', slug: 'thit-bo', category: 'Thịt & Hải sản', defaultUnit: 'g' },
    { name: 'Xương ống bò', slug: 'xuong-ong-bo', category: 'Thịt & Hải sản', defaultUnit: 'kg' },
    { name: 'Sườn cốt lết heo', slug: 'suon-cot-let-heo', category: 'Thịt & Hải sản', defaultUnit: 'g' },
    { name: 'Thịt ba chỉ heo', slug: 'thit-ba-chi-heo', category: 'Thịt & Hải sản', defaultUnit: 'g' },
    { name: 'Phi lê cá hồi', slug: 'phi-le-ca-hoi', category: 'Thịt & Hải sản', defaultUnit: 'g' },
    { name: 'Tôm sú tươi', slug: 'tom-su-tuoi', category: 'Thịt & Hải sản', defaultUnit: 'g' },
    { name: 'Đậu hũ non', slug: 'dau-hu-non', category: 'Đạm thực vật', defaultUnit: 'miếng' },
    // Tinh bột & Mì
    { name: 'Bánh phở tươi', slug: 'banh-pho-tuoi', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    { name: 'Mì Spaghetti', slug: 'mi-spaghetti', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    { name: 'Mì Ramen tươi', slug: 'mi-ramen-tuoi', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    { name: 'Hủ tiếu khô', slug: 'hu-tieu-kho', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    { name: 'Gạo tấm', slug: 'gao-tam', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    { name: 'Bột mì đa dụng', slug: 'bot-mi-da-dung', category: 'Tinh bột & Mì', defaultUnit: 'g' },
    // Rau củ & Thảo mộc
    { name: 'Khoai tây', slug: 'khoai-tay', category: 'Rau củ & Thảo mộc', defaultUnit: 'củ' },
    { name: 'Hành tây', slug: 'hanh-tay', category: 'Rau củ & Thảo mộc', defaultUnit: 'củ' },
    { name: 'Tỏi', slug: 'toi', category: 'Rau củ & Thảo mộc', defaultUnit: 'tép' },
    { name: 'Gừng tươi', slug: 'gung-tuoi', category: 'Rau củ & Thảo mộc', defaultUnit: 'củ' },
    { name: 'Cà rốt', slug: 'ca-rot', category: 'Rau củ & Thảo mộc', defaultUnit: 'củ' },
    { name: 'Cà chua', slug: 'ca-chua', category: 'Rau củ & Thảo mộc', defaultUnit: 'quả' },
    { name: 'Ngó sen tươi', slug: 'ngo-sen-tuoi', category: 'Rau củ & Thảo mộc', defaultUnit: 'g' },
    { name: 'Chanh tươi', slug: 'chanh-tuoi', category: 'Rau củ & Thảo mộc', defaultUnit: 'quả' },
    { name: 'Hành lá', slug: 'hanh-la', category: 'Rau củ & Thảo mộc', defaultUnit: 'nhánh' },
    // Sữa, Trứng & Bơ
    { name: 'Trứng gà', slug: 'trung-ga', category: 'Sữa, Trứng & Bơ', defaultUnit: 'quả' },
    { name: 'Bơ lạt', slug: 'bo-lat', category: 'Sữa, Trứng & Bơ', defaultUnit: 'g' },
    { name: 'Sữa tươi không đường', slug: 'sua-tuoi-khong-duong', category: 'Sữa, Trứng & Bơ', defaultUnit: 'ml' },
    { name: 'Phô mai Mascarpone', slug: 'pho-mai-mascarpone', category: 'Sữa, Trứng & Bơ', defaultUnit: 'g' },
    { name: 'Phô mai Mozzarella', slug: 'pho-mai-mozzarella', category: 'Sữa, Trứng & Bơ', defaultUnit: 'g' },
    { name: 'Phô mai Parmesan', slug: 'pho-mai-parmesan', category: 'Sữa, Trứng & Bơ', defaultUnit: 'g' },
    // Gia vị & Nước sốt
    { name: 'Nước mắm ngon', slug: 'nuoc-mam-ngon', category: 'Gia vị & Sốt', defaultUnit: 'tbsp' },
    { name: 'Nước tương (Xì dầu)', slug: 'nuoc-tuong-xi-dau', category: 'Gia vị & Sốt', defaultUnit: 'tbsp' },
    { name: 'Dầu ô liu', slug: 'dau-o-liu', category: 'Gia vị & Sốt', defaultUnit: 'tbsp' },
    { name: 'Muối tinh', slug: 'muoi-tinh', category: 'Gia vị & Sốt', defaultUnit: 'tsp' },
    { name: 'Đường trắng', slug: 'duong-trang', category: 'Gia vị & Sốt', defaultUnit: 'tbsp' },
    { name: 'Tiêu đen xay', slug: 'tieu-den-xay', category: 'Gia vị & Sốt', defaultUnit: 'tsp' },
  ];

  for (const item of dictionaryItems) {
    await prisma.ingredientDictionary.upsert({
      where: { slug: item.slug },
      update: { category: item.category, defaultUnit: item.defaultUnit },
      create: item,
    });
  }

  console.log('✅ Database seed completed successfully!');
  console.log(`   - Users: ${admin.username} (ADMIN), ${chef.username} (CHEF), ${foodie.username} (USER)`);
  console.log(
    `   - Categories: ${categoryData.length}, Tags: ${tagData.length}, Dictionary Ingredients: ${dictionaryItems.length}`,
  );
  console.log('   - Recipes: 13 (12 PUBLISHED across Asia & Europe, 1 DRAFT), Bookmarks: 1, Reviews: 2');
}

main()
  .catch((error) => {
    console.error('❌ Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
