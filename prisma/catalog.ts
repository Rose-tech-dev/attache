import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, CourseLevel } from "../src/generated/prisma/client";
import { getDatabaseConnectionString } from "../src/lib/database-connection";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: getDatabaseConnectionString() }) });
const courses: { name: string; level: CourseLevel }[] = [
  { name: "Computer Science", level: "DEGREE" },
  { name: "Information Technology", level: "DEGREE" },
  { name: "Business Administration", level: "DEGREE" },
  { name: "Accounting and Finance", level: "DEGREE" },
  { name: "Electrical Engineering", level: "DEGREE" },
  { name: "Hospitality Management", level: "DIPLOMA" },
  { name: "Information and Communication Technology", level: "DIPLOMA" },
  { name: "Mechanical Engineering", level: "DIPLOMA" },
];
async function main() {
  for (const course of courses) {
    if (!await prisma.course.findFirst({ where: { name: course.name, level: course.level, institutionId: null }, select: { id: true } })) {
      await prisma.course.create({ data: course });
    }
  }
  console.log("Shared course catalog is ready. Accounts and existing records were preserved.");
}
main().catch(() => { console.error("Course catalog setup failed."); process.exitCode = 1; }).finally(() => prisma.$disconnect());
