import { PrismaClient, UserRole, VerificationStatus, OrderStatus, PaymentMethod, PaymentStatus, DiscountType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Smart Kitchen database...");

  const passwordHash = await bcrypt.hash("Password123!", 12);

  // 1. Create Super Admin
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@smartkitchen.app" },
    update: {},
    create: {
      email: "admin@smartkitchen.app",
      phone: "+2348000000001",
      passwordHash,
      firstName: "Super",
      lastName: "Admin",
      role: UserRole.SUPER_ADMIN,
      emailVerified: new Date(),
    },
  });

  // 2. Create Customers
  const customerUser1 = await prisma.user.upsert({
    where: { email: "ada@smartkitchen.app" },
    update: {},
    create: {
      email: "ada@smartkitchen.app",
      phone: "+2348011111111",
      passwordHash,
      firstName: "Ada",
      lastName: "Okafor",
      role: UserRole.CUSTOMER,
      emailVerified: new Date(),
      customer: {
        create: {
          walletBalance: 15000,
          loyaltyPoints: 250,
          preferredCuisine: ["Nigerian", "Continental"],
        },
      },
    },
    include: { customer: true },
  });

  const customerAddress = await prisma.address.create({
    data: {
      userId: customerUser1.id,
      label: "Home",
      address: "14 Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      state: "Lagos",
      latitude: 6.4474,
      longitude: 3.4706,
      isDefault: true,
    },
  });

  // 3. Create Restaurants & Menus
  const restaurantOwners = [
    {
      email: "jollof@smartkitchen.app",
      phone: "+2348022222221",
      firstName: "Chidi",
      lastName: "Nwosu",
      restaurant: {
        name: "Jollof Republic",
        slug: "jollof-republic",
        description: "Authentic smoky party jollof, suya, and traditional Nigerian delicacies.",
        logo: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200",
        coverImage: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200",
        address: "22 Akin Adesola Street, Victoria Island",
        city: "Lagos",
        state: "Lagos",
        latitude: 6.4281,
        longitude: 3.4219,
        cuisine: ["Nigerian", "Fast Food"],
        minimumOrder: 2500,
        averageDeliveryTime: 25,
        rating: 4.8,
        totalRatings: 342,
      },
      categories: [
        {
          name: "Signature Rice",
          items: [
            {
              name: "Smoky Party Jollof & Grilled Chicken",
              description: "Firewood-style jollof rice served with spiced grilled chicken and plantain.",
              price: 4500,
              image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600",
              isFeatured: true,
              preparationTime: 20,
              options: [
                {
                  id: "opt-protein",
                  name: "Extra Protein",
                  required: false,
                  maxSelections: 2,
                  choices: [
                    { id: "c1", name: "Beef Suya", price: 1500 },
                    { id: "c2", name: "Fried Plantain (Dodo)", price: 800 },
                  ],
                },
              ],
            },
            {
              name: "Ofada Rice & Ayamase Sauce",
              description: "Local brown rice with spicy green pepper sauce and assorted meat.",
              price: 5500,
              image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600",
              isFeatured: false,
              preparationTime: 25,
            },
          ],
        },
        {
          name: "Grills & Sides",
          items: [
            {
              name: "Beef Suya Platter",
              description: "Spicy peanut-crusted grilled beef skewers with red onions and tomatoes.",
              price: 3800,
              image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600",
              isFeatured: true,
              preparationTime: 15,
            },
          ],
        },
      ],
    },
    {
      email: "tokyo@smartkitchen.app",
      phone: "+2348022222222",
      firstName: "Kenji",
      lastName: "Tanaka",
      restaurant: {
        name: "Tokyo Kitchen & Sushi",
        slug: "tokyo-kitchen-sushi",
        description: "Fresh handcrafted sushi, ramen bowls, and Japanese street food.",
        logo: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=200",
        coverImage: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=1200",
        address: "5B Karimu Kotun Street, Victoria Island",
        city: "Lagos",
        state: "Lagos",
        latitude: 6.4312,
        longitude: 3.4185,
        cuisine: ["Japanese", "Seafood"],
        minimumOrder: 5000,
        averageDeliveryTime: 35,
        rating: 4.9,
        totalRatings: 198,
      },
      categories: [
        {
          name: "Sushi Rolls",
          items: [
            {
              name: "Dragon Roll (8 pcs)",
              description: "Tempura prawn, avocado, cucumber topped with eel sauce and sesame.",
              price: 9500,
              image: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600",
              isFeatured: true,
              preparationTime: 20,
            },
          ],
        },
        {
          name: "Ramen Bowls",
          items: [
            {
              name: "Spicy Miso Ramen",
              description: "Rich miso broth with chashu, soft-boiled egg, corn, and nori.",
              price: 8500,
              image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600",
              isFeatured: true,
              preparationTime: 20,
            },
          ],
        },
      ],
    },
    {
      email: "bella@smartkitchen.app",
      phone: "+2348022222223",
      firstName: "Marco",
      lastName: "Rossi",
      restaurant: {
        name: "Bella Napoli Pizzeria",
        slug: "bella-napoli-pizzeria",
        description: "Wood-fired Neapolitan pizzas and handmade pasta.",
        logo: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=200",
        coverImage: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1200",
        address: "18 Admiralty Road, Lekki Phase 1",
        city: "Lagos",
        state: "Lagos",
        latitude: 6.4489,
        longitude: 3.4731,
        cuisine: ["Italian", "Continental"],
        minimumOrder: 4000,
        averageDeliveryTime: 30,
        rating: 4.7,
        totalRatings: 256,
      },
      categories: [
        {
          name: "Wood-Fired Pizzas",
          items: [
            {
              name: "Margherita Classica",
              description: "San Marzano tomato sauce, fresh mozzarella, and basil leaves.",
              price: 7500,
              discountPrice: 6500,
              image: "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=600",
              isFeatured: true,
              preparationTime: 18,
            },
            {
              name: "Pepperoni Feast",
              description: "Loaded with crispy beef pepperoni and melted mozzarella.",
              price: 9000,
              image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600",
              isFeatured: false,
              preparationTime: 18,
            },
          ],
        },
      ],
    },
  ];

  const defaultOpeningHours = {
    monday: { open: "08:00", close: "22:00", isClosed: false },
    tuesday: { open: "08:00", close: "22:00", isClosed: false },
    wednesday: { open: "08:00", close: "22:00", isClosed: false },
    thursday: { open: "08:00", close: "22:00", isClosed: false },
    friday: { open: "08:00", close: "23:00", isClosed: false },
    saturday: { open: "09:00", close: "23:00", isClosed: false },
    sunday: { open: "10:00", close: "22:00", isClosed: false },
  };

  let firstRestaurantId = "";
  let firstMenuItemId = "";

  for (const owner of restaurantOwners) {
    const user = await prisma.user.upsert({
      where: { email: owner.email },
      update: {},
      create: {
        email: owner.email,
        phone: owner.phone,
        passwordHash,
        firstName: owner.firstName,
        lastName: owner.lastName,
        role: UserRole.RESTAURANT,
        emailVerified: new Date(),
      },
    });

    const restaurant = await prisma.restaurant.upsert({
      where: { slug: owner.restaurant.slug },
      update: {},
      create: {
        userId: user.id,
        ...owner.restaurant,
        phone: owner.phone,
        email: owner.email,
        openingHours: defaultOpeningHours,
        isVerified: true,
        verificationStatus: VerificationStatus.APPROVED,
      },
    });

    if (!firstRestaurantId) firstRestaurantId = restaurant.id;

    for (let i = 0; i < owner.categories.length; i++) {
      const cat = owner.categories[i];
      const category = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: cat.name,
          sortOrder: i,
        },
      });

      for (const item of cat.items) {
        const createdItem = await prisma.menuItem.create({
          data: {
            restaurantId: restaurant.id,
            categoryId: category.id,
            name: item.name,
            description: item.description,
            price: item.price,
            discountPrice: (item as { discountPrice?: number }).discountPrice,
            image: item.image,
            isFeatured: item.isFeatured,
            preparationTime: item.preparationTime,
            options: (item as { options?: unknown }).options ?? undefined,
          },
        });
        if (!firstMenuItemId) firstMenuItemId = createdItem.id;
      }
    }
  }

  // 4. Create Dispatch Riders
  const rider1User = await prisma.user.upsert({
    where: { email: "rider1@smartkitchen.app" },
    update: {},
    create: {
      email: "rider1@smartkitchen.app",
      phone: "+2348033333331",
      passwordHash,
      firstName: "Emeka",
      lastName: "Obi",
      role: UserRole.RIDER,
      emailVerified: new Date(),
    },
  });

  const rider1 = await prisma.rider.upsert({
    where: { userId: rider1User.id },
    update: {},
    create: {
      userId: rider1User.id,
      vehicleType: "MOTORCYCLE",
      vehiclePlate: "LSD-452-AB",
      vehicleModel: "Bajaj Boxer",
      isOnline: true,
      isAvailable: true,
      currentLatitude: 6.435,
      currentLongitude: 3.435,
      serviceArea: "Lagos Island & Lekki",
      rating: 4.9,
      totalRatings: 120,
      totalDeliveries: 145,
      walletBalance: 42500,
      verificationStatus: VerificationStatus.APPROVED,
    },
  });

  const rider2User = await prisma.user.upsert({
    where: { email: "rider2@smartkitchen.app" },
    update: {},
    create: {
      email: "rider2@smartkitchen.app",
      phone: "+2348033333332",
      passwordHash,
      firstName: "Tunde",
      lastName: "Bakare",
      role: UserRole.RIDER,
      emailVerified: new Date(),
    },
  });

  await prisma.rider.upsert({
    where: { userId: rider2User.id },
    update: {},
    create: {
      userId: rider2User.id,
      vehicleType: "MOTORCYCLE",
      vehiclePlate: "KJA-891-XY",
      vehicleModel: "TVS Apache",
      isOnline: true,
      isAvailable: true,
      currentLatitude: 6.445,
      currentLongitude: 3.465,
      serviceArea: "Lekki & Victoria Island",
      rating: 4.7,
      totalRatings: 88,
      totalDeliveries: 95,
      walletBalance: 28000,
      verificationStatus: VerificationStatus.APPROVED,
    },
  });

  // 5. Create Sample Order
  if (customerUser1.customer && firstRestaurantId && firstMenuItemId) {
    const order = await prisma.order.create({
      data: {
        orderNumber: "SK-DEMO001",
        customerId: customerUser1.customer.id,
        restaurantId: firstRestaurantId,
        riderId: rider1.id,
        deliveryAddressId: customerAddress.id,
        deliveryAddressSnap: {
          label: customerAddress.label,
          address: customerAddress.address,
          city: customerAddress.city,
          state: customerAddress.state,
          latitude: customerAddress.latitude,
          longitude: customerAddress.longitude,
        },
        status: OrderStatus.DELIVERED,
        subtotal: 4500,
        deliveryFee: 1000,
        serviceFee: 250,
        total: 5750,
        commissionAmount: 675,
        paymentMethod: PaymentMethod.PAYSTACK,
        paymentStatus: PaymentStatus.SUCCESS,
        actualDeliveryTime: new Date(),
        items: {
          create: [
            {
              menuItemId: firstMenuItemId,
              name: "Smoky Party Jollof & Grilled Chicken",
              price: 4500,
              quantity: 1,
            },
          ],
        },
        payment: {
          create: {
            provider: PaymentMethod.PAYSTACK,
            reference: "PSK-DEMO-001",
            amount: 5750,
            status: PaymentStatus.SUCCESS,
            paidAt: new Date(),
          },
        },
      },
    });

    await prisma.review.create({
      data: {
        userId: customerUser1.id,
        orderId: order.id,
        restaurantId: firstRestaurantId,
        targetType: "RESTAURANT",
        rating: 5,
        comment: "Best smoky jollof in Lagos! Arrived hot and fresh.",
      },
    });
  }

  // 6. Create Coupons, Banners, and System Settings
  await prisma.coupon.upsert({
    where: { code: "WELCOME20" },
    update: {},
    create: {
      code: "WELCOME20",
      description: "20% off your first order on Smart Kitchen",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      minOrder: 3000,
      maxDiscount: 2000,
      usageLimit: 1000,
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.banner.create({
    data: {
      title: "Craving Smoky Jollof?",
      subtitle: "Get 20% off your first order with code WELCOME20",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200",
      link: "/restaurants",
      sortOrder: 1,
    },
  });

  const defaultSettings = [
    { key: "default_commission_rate", value: 15, group: "COMMISSION" },
    { key: "base_delivery_fee", value: 800, group: "DELIVERY" },
    { key: "per_km_delivery_fee", value: 150, group: "DELIVERY" },
    { key: "service_fee_percentage", value: 5, group: "COMMISSION" },
    { key: "rider_accept_timeout_seconds", value: 60, group: "GENERAL" },
    { key: "enable_auto_dispatch", value: true, group: "FEATURE_FLAG" },
    { key: "enable_cash_on_delivery", value: true, group: "FEATURE_FLAG" },
  ];

  for (const setting of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        key: setting.key,
        value: setting.value,
        group: setting.group,
        updatedBy: adminUser.id,
      },
    });
  }

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
