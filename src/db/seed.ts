import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { products, registrationFields, storeSettings } from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Default Store Settings (singleton id = 1)
  await db
    .insert(storeSettings)
    .values({
      id: 1,
      brandName: 'JerseyCraft BD',
      minOrderQuantity: 10,
      deliveryCharge: 120,
      bkashNumber: '01711-234567',
      nagadNumber: '01811-234567',
      dbblNumber: '01911-234567',
      supportPhone: '+880 1711-234567',
      supportEmail: 'support@jerseycraft.bd',
    })
    .onConflictDoNothing({ target: storeSettings.id });

  // 2. Default Registration Form Fields (admin can customize, add, remove anytime)
  const [{ value: fieldCount }] = await db.select({ value: count() }).from(registrationFields);
  if (Number(fieldCount) === 0) {
    await db.insert(registrationFields).values([
      {
        fieldKey: 'full_name',
        labelBn: 'পূর্ণ নাম',
        labelEn: 'Full Name',
        fieldType: 'text',
        placeholderBn: 'আপনার পুরো নাম লিখুন',
        options: [],
        required: true,
        enabled: true,
        sortOrder: 1,
      },
      {
        fieldKey: 'phone',
        labelBn: 'মোবাইল নম্বর',
        labelEn: 'Phone Number',
        fieldType: 'tel',
        placeholderBn: '01XXXXXXXXX',
        options: [],
        required: true,
        enabled: true,
        sortOrder: 2,
      },
      {
        fieldKey: 'team_or_club',
        labelBn: 'টিম / ক্লাব / প্রতিষ্ঠানের নাম',
        labelEn: 'Team / Club Name',
        fieldType: 'text',
        placeholderBn: 'যেমন: ঢাকা ইউনাইটেড এফসি',
        options: [],
        required: false,
        enabled: true,
        sortOrder: 3,
      },
      {
        fieldKey: 'district',
        labelBn: 'জেলা',
        labelEn: 'District',
        fieldType: 'select',
        placeholderBn: 'জেলা নির্বাচন করুন',
        options: ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'সিলেট', 'বরিশাল', 'রংপুর', 'ময়মনসিংহ', 'অন্যান্য'],
        required: true,
        enabled: true,
        sortOrder: 4,
      },
      {
        fieldKey: 'delivery_address',
        labelBn: 'সম্পূর্ণ ডেলিভারি ঠিকানা',
        labelEn: 'Delivery Address',
        fieldType: 'textarea',
        placeholderBn: 'বাড়ি নং, রোড, এলাকা / থানা লিখুন',
        options: [],
        required: true,
        enabled: true,
        sortOrder: 5,
      },
    ]);
  }

  // 3. Default Featured Jersey Products
  const [{ value: productCount }] = await db.select({ value: count() }).from(products);
  if (Number(productCount) === 0) {
    await db.insert(products).values([
      {
        nameBn: 'এমেরাল্ড প্রো ফুটবল কিট',
        nameEn: 'Emerald Pro Football Kit',
        category: 'football',
        descriptionBn: 'হালকা ও ঘাম শোষক ডট-নিট কাপড়ে তৈরি প্রিমিয়াম ফুটবল জার্সি। ডায়াগোনাল স্ট্রাইপ এবং কাস্টম ভি-নেক কলার ট্রিম।',
        basePrice: 380,
        fabricDefault: 'dot_knit_160',
        collarDefault: 'v_neck',
        sleeveDefault: 'half',
        primaryColor: '#046A4E',
        secondaryColor: '#FFFFFF',
        accentColor: '#0F172A',
        imageUrl: '/src/assets/images/jersey_emerald_football_1797852109928.jpg',
        featured: true,
        active: true,
      },
      {
        nameBn: 'রয়্যাল নেভি ক্রিকেট পোলো',
        nameEn: 'Royal Navy Cricket Polo',
        category: 'cricket',
        descriptionBn: 'টুর্নামেন্ট ও কর্পোরেট ক্রিকেট দলের জন্য আরামদায়ক পিকে পলিয়েস্টার পোলো কলার জার্সি, জ্যামিতিক সাইড প্যানেলসহ।',
        basePrice: 460,
        fabricDefault: 'pique_poly',
        collarDefault: 'polo',
        sleeveDefault: 'half',
        primaryColor: '#1E293B',
        secondaryColor: '#DC2626',
        accentColor: '#FFFFFF',
        imageUrl: '/src/assets/images/jersey_cricket_polo_1797852110567.jpg',
        featured: true,
        active: true,
      },
      {
        nameBn: 'অবসিডিয়ান ই-স্পোর্টস ফুল স্লিভ',
        nameEn: 'Obsidian Esports Full Sleeve',
        category: 'esports',
        descriptionBn: 'গেমিং ও ই-স্পোর্টস টিমের জন্য আধুনিক চাইনিজ কলার ও ফুল হাতা ইন্টারলক জার্সি। উজ্জ্বল সাবলিমেশন প্রিন্ট গ্যারান্টি।',
        basePrice: 520,
        fabricDefault: 'interlock_pro',
        collarDefault: 'mandarin',
        sleeveDefault: 'full',
        primaryColor: '#111827',
        secondaryColor: '#EF4444',
        accentColor: '#F8FAFC',
        imageUrl: '/src/assets/images/jersey_esports_raglan_1797852109364.jpg',
        featured: true,
        active: true,
      },
      {
        nameBn: 'চক মিনিমাল ট্রেনিং ও ম্যারাথন',
        nameEn: 'Chalk Minimal Training Kit',
        category: 'training',
        descriptionBn: 'দৌড়, ক্লাব প্র্যাকটিস এবং বিশ্ববিদ্যালয় ইভেন্টের জন্য আল্ট্রা-লাইট রাগলান হাতা রাউন্ড নেক জার্সি।',
        basePrice: 340,
        fabricDefault: 'mesh_180',
        collarDefault: 'round_neck',
        sleeveDefault: 'half',
        primaryColor: '#F8FAFC',
        secondaryColor: '#065F46',
        accentColor: '#1E293B',
        imageUrl: '/src/assets/images/jersey_training_minimal_1797852111214.jpg',
        featured: true,
        active: true,
      },
    ]);
  }
}
