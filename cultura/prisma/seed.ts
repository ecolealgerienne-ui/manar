import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { CATEGORIES } from "../src/data/categories";
import { slugify } from "../src/lib/text";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

for (const [position, cat] of CATEGORIES.entries()) {
  const data = { name: cat.name, description: cat.description, position };
  const parent = await db.category.upsert({ where: { slug: cat.slug }, update: data, create: { slug: cat.slug, ...data } });
  for (const [childPos, name] of cat.children.entries()) {
    const slug = `${cat.slug}-${slugify(name)}`;
    const child = { name, position: childPos, parentId: parent.id };
    await db.category.upsert({ where: { slug }, update: child, create: { slug, ...child } });
  }
}
console.log(`${await db.category.count()} catégories en base.`);
await db.$disconnect();
