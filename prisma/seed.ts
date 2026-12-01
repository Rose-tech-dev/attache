import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  InstitutionType,
  CourseLevel,
  PostingType,
  PostingStatus,
  ApplicationStatus,
  PlacementStatus,
  LogbookApprovalStatus,
  AssessorType,
} from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Dev-only password for every seeded account. Never use in production.
// Note: this is shorter/simpler than the app's own registration password
// rules (8+ chars, letter + number) — that's fine here since seeded users
// are inserted directly, bypassing the registration form's Zod validation;
// it only means you couldn't register a *new* account with this password.
const SEED_PASSWORD = "Passuni";

async function hashPassword(password: string) {
  return hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

function weeksAgo(weeks: number) {
  const date = new Date();
  date.setDate(date.getDate() - weeks * 7);
  return date;
}

function weeksFromNow(weeks: number) {
  const date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  return date;
}

async function main() {
  console.log("Clearing existing data...");
  // Delete in FK-dependency order so this script is safely re-runnable.
  await prisma.review.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.logbookEntry.deleteMany();
  await prisma.placement.deleteMany();
  await prisma.application.deleteMany();
  await prisma.posting.deleteMany();
  await prisma.partnership.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.course.deleteMany();
  await prisma.company.deleteMany();
  await prisma.institution.deleteMany();

  const passwordHash = await hashPassword(SEED_PASSWORD);

  // ---------------------------------------------------------------------
  // Institutions
  // Domains below are illustrative examples for local development/testing
  // of the domain-matching flow — verify real domains before production use.
  // ---------------------------------------------------------------------
  console.log("Seeding institutions...");

  const uon = await prisma.institution.create({
    data: {
      name: "University of Nairobi",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Nairobi",
      contactPersonName: "Grace Mutiso",
      contactEmail: "attachments@uonbi.ac.ke",
      emailDomains: ["uonbi.ac.ke"],
    },
  });

  const jkuat = await prisma.institution.create({
    data: {
      name: "Jomo Kenyatta University of Agriculture and Technology",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Kiambu",
      contactPersonName: "Peter Kamau",
      contactEmail: "industrial-liaison@jkuat.ac.ke",
      emailDomains: ["jkuat.ac.ke", "students.jkuat.ac.ke"],
    },
  });

  const kttc = await prisma.institution.create({
    data: {
      name: "Kenya Technical Trainers College",
      type: InstitutionType.TVET,
      verified: true,
      county: "Nairobi",
      contactPersonName: "Susan Njeri",
      contactEmail: "attachments@kttc.ac.ke",
      emailDomains: ["kttc.ac.ke"],
    },
  });

  const mombasaTti = await prisma.institution.create({
    data: {
      name: "Mombasa Technical Training Institute",
      type: InstitutionType.TVET,
      verified: false,
      county: "Mombasa",
      contactPersonName: "Ali Hassan",
      contactEmail: "info@mombasatti.ac.ke",
      emailDomains: ["mombasatti.ac.ke"],
    },
  });

  // KCA University — modelled as one Institution row per campus, since the
  // schema keys courses/students/placements off a single institutionId and
  // each campus realistically runs its own local admissions/placement
  // office. All campuses share the university's real email domain
  // (kcau.ac.ke); only the Main Campus is seeded with it for domain-match
  // purposes so student sign-up auto-detection resolves unambiguously —
  // students at other campuses still select their campus manually.
  const kcaMain = await prisma.institution.create({
    data: {
      name: "KCA University - Main Campus",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Nairobi",
      contactPersonName: "Esther Wambui",
      contactEmail: "admissions@kcau.ac.ke",
      emailDomains: ["kcau.ac.ke", "students.kcau.ac.ke"],
    },
  });

  const kcaTown = await prisma.institution.create({
    data: {
      name: "KCA University - Town Campus",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Nairobi",
      contactPersonName: "Michael Odera",
      contactEmail: "town.campus@kcau.ac.ke",
      emailDomains: [],
    },
  });

  const kcaKitengela = await prisma.institution.create({
    data: {
      name: "KCA University - Kitengela Campus",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Kajiado",
      contactPersonName: "Ruth Nafula",
      contactEmail: "kitengela.campus@kcau.ac.ke",
      emailDomains: [],
    },
  });

  const kcaWestern = await prisma.institution.create({
    data: {
      name: "KCA University - Western Campus (Kisumu)",
      type: InstitutionType.UNIVERSITY,
      verified: true,
      county: "Kisumu",
      contactPersonName: "Collins Owino",
      contactEmail: "western.campus@kcau.ac.ke",
      emailDomains: [],
    },
  });

  // ---------------------------------------------------------------------
  // Courses — a shared/global catalogue (institutionId null) plus
  // institution-specific courses to demonstrate both paths.
  // ---------------------------------------------------------------------
  console.log("Seeding courses...");

  const [bscComputerScience, bcom, dipIct] = await Promise.all([
    prisma.course.create({
      data: { name: "Bachelor of Science in Computer Science", level: CourseLevel.DEGREE },
    }),
    prisma.course.create({
      data: { name: "Bachelor of Commerce", level: CourseLevel.DEGREE },
    }),
    prisma.course.create({
      data: { name: "Diploma in Information Communication Technology", level: CourseLevel.DIPLOMA },
    }),
  ]);

  // Additional catalogue entries so filters and browse screens have more
  // variety to show, even though no seeded student is enrolled in them.
  await Promise.all([
    prisma.course.create({
      data: { name: "Diploma in Electrical and Electronic Engineering", level: CourseLevel.DIPLOMA },
    }),
    prisma.course.create({
      data: { name: "Certificate in Information Communication Technology", level: CourseLevel.CERTIFICATE },
    }),
  ]);

  const mechatronicEng = await prisma.course.create({
    data: {
      name: "Bachelor of Science in Mechatronic Engineering",
      level: CourseLevel.DEGREE,
      institutionId: jkuat.id,
    },
  });

  // Shared across all KCA campuses (not scoped to one institutionId), since
  // the same degree programme is typically offered at each campus — matches
  // how registerStudentAction validates course/institution pairing.
  const bbit = await prisma.course.create({
    data: {
      name: "Bachelor of Business Information Technology",
      level: CourseLevel.DEGREE,
    },
  });

  const actuarialScience = await prisma.course.create({
    data: {
      name: "Bachelor of Science in Actuarial Science",
      level: CourseLevel.DEGREE,
    },
  });

  // ---------------------------------------------------------------------
  // Companies
  // ---------------------------------------------------------------------
  console.log("Seeding companies...");

  const safaricom = await prisma.company.create({
    data: {
      name: "Safaricom PLC",
      industry: "Telecommunications",
      description: "Kenya's leading telecommunications and mobile money provider.",
      verified: true,
      county: "Nairobi",
      contactPersonName: "Wanjiku Kariuki",
      contactEmail: "hr@safaricom.co.ke",
      emailDomain: "safaricom.co.ke",
    },
  });

  const equityBank = await prisma.company.create({
    data: {
      name: "Equity Bank Kenya",
      industry: "Banking & Finance",
      description: "A leading commercial bank offering retail and corporate banking across East Africa.",
      verified: true,
      county: "Nairobi",
      contactPersonName: "David Mwangi",
      contactEmail: "careers@equitybank.co.ke",
      emailDomain: "equitybank.co.ke",
    },
  });

  const craftSilicon = await prisma.company.create({
    data: {
      name: "Craft Silicon",
      industry: "Software Development",
      description: "A fintech software company building core banking and lending platforms.",
      verified: true,
      county: "Nairobi",
      contactPersonName: "Faith Njoroge",
      contactEmail: "hr@craftsilicon.com",
      emailDomain: "craftsilicon.com",
    },
  });

  const twigaFoods = await prisma.company.create({
    data: {
      name: "Twiga Foods",
      industry: "Agritech & Logistics",
      description: "A B2B food distribution platform connecting farmers to retailers.",
      verified: false,
      county: "Nairobi",
      contactPersonName: "Omondi Otieno",
      contactEmail: "hr@twiga.com",
      emailDomain: "twiga.com",
    },
  });

  const kcbBank = await prisma.company.create({
    data: {
      name: "KCB Bank Group",
      industry: "Banking & Finance",
      description:
        "Kenya's largest commercial bank group by assets, offering retail, corporate, and investment banking across East Africa, known for its annual Management Trainee Programme for recent graduates.",
      verified: true,
      county: "Nairobi",
      contactPersonName: "Lucy Njeri",
      contactEmail: "careers@kcbgroup.com",
      emailDomain: "kcbgroup.com",
    },
  });

  const deloitteEA = await prisma.company.create({
    data: {
      name: "Deloitte East Africa",
      industry: "Professional Services (Audit, Tax & Consulting)",
      description:
        "Part of the Deloitte global network, providing audit & assurance, tax & legal, and consulting services across East Africa, with a well-known annual graduate recruitment programme.",
      verified: true,
      county: "Nairobi",
      contactPersonName: "Brian Kiptoo",
      contactEmail: "graduaterecruitment@deloitte.com",
      emailDomain: "deloitte.com",
    },
  });

  // ---------------------------------------------------------------------
  // Users — institution staff, company staff, students
  // ---------------------------------------------------------------------
  console.log("Seeding users...");

  const jkuatStaff = await prisma.user.create({
    data: {
      email: "registrar@jkuat.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: jkuat.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "admissions@uonbi.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: uon.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "office@kttc.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: kttc.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "admissions@kcau.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: kcaMain.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "town.campus@kcau.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: kcaTown.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "kitengela.campus@kcau.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: kcaKitengela.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "western.campus@kcau.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: kcaWestern.id,
    },
  });

  const uonStaff = await prisma.user.create({
    data: {
      email: "supervisor@uonbi.ac.ke",
      passwordHash,
      role: "INSTITUTION",
      domainVerified: true,
      institutionId: uon.id,
    },
  });

  const safaricomStaff = await prisma.user.create({
    data: {
      email: "hr@safaricom.co.ke",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: safaricom.id,
    },
  });

  const equityStaff = await prisma.user.create({
    data: {
      email: "careers@equitybank.co.ke",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: equityBank.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "hr@craftsilicon.com",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: craftSilicon.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "hr@twiga.com",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: twigaFoods.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "careers@kcbgroup.com",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: kcbBank.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "graduaterecruitment@deloitte.com",
      passwordHash,
      role: "COMPANY",
      domainVerified: true,
      companyId: deloitteEA.id,
    },
  });

  const janeUser = await prisma.user.create({
    data: {
      email: "jane.wanjiru@students.jkuat.ac.ke",
      passwordHash,
      role: "STUDENT",
      domainVerified: true,
    },
  });
  const jane = await prisma.studentProfile.create({
    data: {
      userId: janeUser.id,
      fullName: "Jane Wanjiru",
      institutionId: jkuat.id,
      courseId: bscComputerScience.id,
      yearOfStudy: 4,
      county: "Kiambu",
      skills: ["JavaScript", "React", "SQL", "Git"],
      bio: "Final-year Computer Science student interested in backend engineering.",
      phone: "+254712345001",
    },
  });

  const brianUser = await prisma.user.create({
    data: {
      email: "brian.otieno@kttc.ac.ke",
      passwordHash,
      role: "STUDENT",
      domainVerified: true,
    },
  });
  const brian = await prisma.studentProfile.create({
    data: {
      userId: brianUser.id,
      fullName: "Brian Otieno",
      institutionId: kttc.id,
      courseId: dipIct.id,
      yearOfStudy: 2,
      county: "Nairobi",
      skills: ["Networking", "Hardware troubleshooting", "Python"],
      bio: "Diploma student passionate about IT support and networking.",
      phone: "+254712345002",
    },
  });

  const mercyUser = await prisma.user.create({
    data: {
      email: "mercy.achieng@gmail.com",
      passwordHash,
      role: "STUDENT",
      domainVerified: false,
    },
  });
  const mercy = await prisma.studentProfile.create({
    data: {
      userId: mercyUser.id,
      fullName: "Mercy Achieng",
      institutionId: uon.id,
      courseId: bcom.id,
      yearOfStudy: 3,
      county: "Nairobi",
      skills: ["Excel", "Financial analysis", "Customer service"],
      bio: "Commerce student with a finance option, recently completed a bank attachment.",
      phone: "+254712345003",
    },
  });

  const kevinUser = await prisma.user.create({
    data: {
      email: "kevin.wafula@students.kcau.ac.ke",
      passwordHash,
      role: "STUDENT",
      domainVerified: true,
    },
  });
  const kevin = await prisma.studentProfile.create({
    data: {
      userId: kevinUser.id,
      fullName: "Kevin Wafula Otieno",
      institutionId: kcaMain.id,
      courseId: bbit.id,
      yearOfStudy: 3,
      county: "Nairobi",
      skills: ["Java", "SQL", "Business analysis", "MS Excel"],
      bio: "Business Information Technology student interested in fintech and audit technology.",
      phone: "+254712345004",
    },
  });

  const faithUser = await prisma.user.create({
    data: {
      email: "faith.kamau@students.kcau.ac.ke",
      passwordHash,
      role: "STUDENT",
      domainVerified: false,
    },
  });
  const faith = await prisma.studentProfile.create({
    data: {
      userId: faithUser.id,
      fullName: "Faith Wanjiku Kamau",
      institutionId: kcaTown.id,
      courseId: actuarialScience.id,
      yearOfStudy: 2,
      county: "Nairobi",
      skills: ["Statistics", "Risk analysis", "Excel", "R programming"],
      bio: "Actuarial Science student at the Town Campus, keen on banking and insurance analytics.",
      phone: "+254712345005",
    },
  });

  // Additional students so every institution's student list shows more than
  // a single entry — these don't need placements/applications, just a
  // realistic spread across institutions and courses.
  const additionalStudents = [
    {
      email: "david.kimani@students.jkuat.ac.ke",
      fullName: "David Kimani Mwangi",
      institutionId: jkuat.id,
      courseId: mechatronicEng.id,
      yearOfStudy: 2,
      county: "Kiambu",
      skills: ["CAD", "Robotics", "C++"],
      bio: "Mechatronic Engineering student interested in industrial automation.",
      phone: "+254712345006",
      domainVerified: true,
    },
    {
      email: "grace.wambui@students.jkuat.ac.ke",
      fullName: "Grace Wambui",
      institutionId: jkuat.id,
      courseId: bscComputerScience.id,
      yearOfStudy: 2,
      county: "Nairobi",
      skills: ["Python", "Data structures", "Figma"],
      bio: "Second-year Computer Science student exploring UI/UX alongside software development.",
      phone: "+254712345007",
      domainVerified: true,
    },
    {
      email: "peter.otieno@uonbi.ac.ke",
      fullName: "Peter Otieno",
      institutionId: uon.id,
      courseId: bcom.id,
      yearOfStudy: 2,
      county: "Nairobi",
      skills: ["Bookkeeping", "Excel", "Communication"],
      bio: "Commerce student with an accounting option.",
      phone: "+254712345008",
      domainVerified: true,
    },
    {
      email: "sarah.nekesa@uonbi.ac.ke",
      fullName: "Sarah Nekesa",
      institutionId: uon.id,
      courseId: bcom.id,
      yearOfStudy: 4,
      county: "Nairobi",
      skills: ["Financial modelling", "Excel", "Public speaking"],
      bio: "Final-year Commerce student aiming for a career in corporate finance.",
      phone: "+254712345009",
      domainVerified: true,
    },
    {
      email: "alice.wanjala@kttc.ac.ke",
      fullName: "Alice Wanjala",
      institutionId: kttc.id,
      courseId: dipIct.id,
      yearOfStudy: 1,
      county: "Nairobi",
      skills: ["Microsoft Office", "Basic networking"],
      bio: "First-year Diploma in ICT student.",
      phone: "+254712345010",
      domainVerified: true,
    },
    {
      email: "linet.chebet@students.kcau.ac.ke",
      fullName: "Linet Chebet",
      institutionId: kcaMain.id,
      courseId: bbit.id,
      yearOfStudy: 1,
      county: "Nairobi",
      skills: ["Excel", "SQL basics"],
      bio: "First-year Business Information Technology student at the Main Campus.",
      phone: "+254712345011",
      domainVerified: true,
    },
    {
      email: "dennis.kiptoo@students.kcau.ac.ke",
      fullName: "Dennis Kiptoo",
      institutionId: kcaKitengela.id,
      courseId: actuarialScience.id,
      yearOfStudy: 3,
      county: "Kajiado",
      skills: ["Statistics", "Excel", "R programming"],
      bio: "Actuarial Science student at the Kitengela Campus.",
      phone: "+254712345012",
      domainVerified: false,
    },
    {
      email: "brenda.achieng@students.kcau.ac.ke",
      fullName: "Brenda Achieng",
      institutionId: kcaWestern.id,
      courseId: bbit.id,
      yearOfStudy: 2,
      county: "Kisumu",
      skills: ["Java", "MS Excel"],
      bio: "Business Information Technology student at the Western Campus in Kisumu.",
      phone: "+254712345013",
      domainVerified: false,
    },
  ] as const;

  for (const student of additionalStudents) {
    const user = await prisma.user.create({
      data: {
        email: student.email,
        passwordHash,
        role: "STUDENT",
        domainVerified: student.domainVerified,
      },
    });
    await prisma.studentProfile.create({
      data: {
        userId: user.id,
        fullName: student.fullName,
        institutionId: student.institutionId,
        courseId: student.courseId,
        yearOfStudy: student.yearOfStudy,
        county: student.county,
        skills: [...student.skills],
        bio: student.bio,
        phone: student.phone,
      },
    });
  }

  // ---------------------------------------------------------------------
  // Postings
  // ---------------------------------------------------------------------
  console.log("Seeding postings...");

  const swePosting = await prisma.posting.create({
    data: {
      companyId: safaricom.id,
      title: "Software Engineering Intern",
      description:
        "Join the digital platforms team to build and test features on Safaricom's customer-facing apps.",
      type: PostingType.INTERNSHIP,
      county: "Nairobi",
      durationWeeks: 12,
      stipend: 25000,
      slots: 5,
      relevantFields: ["Computer Science", "Software Engineering", "ICT"],
      applicationDeadline: weeksFromNow(3),
      status: PostingStatus.OPEN,
    },
  });

  await prisma.posting.create({
    data: {
      companyId: safaricom.id,
      title: "Network Operations Attachment",
      description: "Support the network operations centre with monitoring and fault escalation.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 8,
      slots: 3,
      relevantFields: ["Electrical Engineering", "Telecommunications"],
      applicationDeadline: weeksFromNow(4),
      status: PostingStatus.OPEN,
    },
  });

  await prisma.posting.create({
    data: {
      companyId: equityBank.id,
      title: "Finance & Banking Attachment",
      description: "Rotate through retail banking, credit, and finance departments in a branch setting.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 10,
      stipend: 15000,
      slots: 4,
      relevantFields: ["Commerce", "Finance", "Accounting"],
      applicationDeadline: weeksFromNow(2),
      status: PostingStatus.OPEN,
    },
  });

  const backendPosting = await prisma.posting.create({
    data: {
      companyId: craftSilicon.id,
      title: "Backend Developer Internship",
      description: "Work with the core banking engineering team on APIs used by lenders across Africa.",
      type: PostingType.INTERNSHIP,
      county: "Nairobi",
      durationWeeks: 12,
      stipend: 20000,
      slots: 2,
      relevantFields: ["Computer Science", "ICT"],
      applicationDeadline: weeksFromNow(5),
      status: PostingStatus.OPEN,
    },
  });

  await prisma.posting.create({
    data: {
      companyId: twigaFoods.id,
      title: "Logistics Attachment",
      description: "Support route planning and warehouse operations for last-mile food distribution.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 8,
      slots: 3,
      relevantFields: ["Supply Chain", "Logistics"],
      applicationDeadline: weeksAgo(1),
      status: PostingStatus.CLOSED,
    },
  });

  const equityPastPosting = await prisma.posting.create({
    data: {
      companyId: equityBank.id,
      title: "Retail Banking Attachment (2025 intake)",
      description: "Completed intake — kept for historical placement records.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 10,
      stipend: 12000,
      slots: 6,
      relevantFields: ["Commerce", "Finance"],
      applicationDeadline: weeksAgo(30),
      status: PostingStatus.CLOSED,
    },
  });

  // Modelled on KCB Group's real annual Management Trainee Programme and
  // Deloitte East Africa's real Annual Graduate Recruitment Programme,
  // scoped down to attachment/internship-length postings for this platform.
  const kcbFinancePosting = await prisma.posting.create({
    data: {
      companyId: kcbBank.id,
      title: "Finance & Actuarial Science Attachment",
      description:
        "Rotate through retail banking, credit risk, and actuarial/finance functions, working alongside KCB's finance team on real reporting and risk analysis tasks. Open to students of Finance, Actuarial Science, Economics, Statistics, or Business-related fields.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 12,
      stipend: 20000,
      slots: 6,
      relevantFields: ["Finance", "Actuarial Science", "Economics", "Statistics", "Business"],
      applicationDeadline: weeksFromNow(4),
      status: PostingStatus.OPEN,
    },
  });

  await prisma.posting.create({
    data: {
      companyId: kcbBank.id,
      title: "Technology Internship",
      description:
        "Join KCB's technology team working on core banking systems and digital channels. Open to Computer Science, IT, and related fields.",
      type: PostingType.INTERNSHIP,
      county: "Nairobi",
      durationWeeks: 12,
      stipend: 22000,
      slots: 4,
      relevantFields: ["Computer Science", "Information Technology", "Software Engineering"],
      applicationDeadline: weeksFromNow(4),
      status: PostingStatus.OPEN,
    },
  });

  const deloitteAuditPosting = await prisma.posting.create({
    data: {
      companyId: deloitteEA.id,
      title: "Audit & Assurance Internship",
      description:
        "Support audit engagement teams across a range of client industries, gaining exposure to financial statement audits and assurance methodology. Open to students in Accounting, Finance, Commerce, or Business-related fields.",
      type: PostingType.INTERNSHIP,
      county: "Nairobi",
      durationWeeks: 10,
      stipend: 18000,
      slots: 8,
      relevantFields: ["Accounting", "Finance", "Commerce", "Business"],
      applicationDeadline: weeksFromNow(6),
      status: PostingStatus.OPEN,
    },
  });

  await prisma.posting.create({
    data: {
      companyId: deloitteEA.id,
      title: "Tax & Legal Attachment",
      description:
        "Work with the Tax & Legal practice on compliance, advisory, and research tasks for clients across East Africa. Open to students of Law, Accounting, Finance, or Business-related fields.",
      type: PostingType.ATTACHMENT,
      county: "Nairobi",
      durationWeeks: 10,
      stipend: 18000,
      slots: 3,
      relevantFields: ["Law", "Accounting", "Tax", "Finance"],
      applicationDeadline: weeksFromNow(5),
      status: PostingStatus.OPEN,
    },
  });

  // ---------------------------------------------------------------------
  // Applications
  // ---------------------------------------------------------------------
  console.log("Seeding applications...");

  await prisma.application.create({
    data: {
      studentId: jane.id,
      postingId: swePosting.id,
      status: ApplicationStatus.ACCEPTED,
    },
  });

  await prisma.application.create({
    data: {
      studentId: brian.id,
      postingId: backendPosting.id,
      status: ApplicationStatus.APPLIED,
    },
  });

  const mercyApplication = await prisma.application.create({
    data: {
      studentId: mercy.id,
      postingId: equityPastPosting.id,
      status: ApplicationStatus.ACCEPTED,
    },
  });

  // Fresh, not-yet-decided applications — a ready-made scenario for walking
  // through the shortlist → accept → confirm-placement flow end to end.
  await prisma.application.create({
    data: {
      studentId: kevin.id,
      postingId: deloitteAuditPosting.id,
      status: ApplicationStatus.APPLIED,
    },
  });

  await prisma.application.create({
    data: {
      studentId: faith.id,
      postingId: kcbFinancePosting.id,
      status: ApplicationStatus.SHORTLISTED,
    },
  });

  // ---------------------------------------------------------------------
  // Placements
  // ---------------------------------------------------------------------
  console.log("Seeding placements...");

  const janePlacement = await prisma.placement.create({
    data: {
      studentId: jane.id,
      companyId: safaricom.id,
      postingId: swePosting.id,
      institutionId: jkuat.id,
      startDate: weeksAgo(3),
      status: PlacementStatus.ACTIVE,
      academicSupervisorId: jkuatStaff.id,
      industrySupervisorId: safaricomStaff.id,
    },
  });

  const mercyPlacement = await prisma.placement.create({
    data: {
      studentId: mercy.id,
      companyId: equityBank.id,
      postingId: mercyApplication.postingId,
      institutionId: uon.id,
      startDate: weeksAgo(30),
      endDate: weeksAgo(20),
      status: PlacementStatus.COMPLETED,
      academicSupervisorId: uonStaff.id,
      industrySupervisorId: equityStaff.id,
    },
  });

  // ---------------------------------------------------------------------
  // Logbook entries (Jane's active placement)
  // ---------------------------------------------------------------------
  console.log("Seeding logbook entries...");

  await prisma.logbookEntry.create({
    data: {
      placementId: janePlacement.id,
      weekNumber: 1,
      dateFrom: weeksAgo(3),
      dateTo: weeksAgo(2),
      activities:
        "Set up development environment, reviewed the digital platforms codebase, and paired with a senior engineer on a bug fix in the billing API.",
      hours: 40,
      approvalStatus: LogbookApprovalStatus.APPROVED,
      supervisorComment: "Good first week — settled in quickly.",
    },
  });

  await prisma.logbookEntry.create({
    data: {
      placementId: janePlacement.id,
      weekNumber: 2,
      dateFrom: weeksAgo(2),
      dateTo: weeksAgo(1),
      activities:
        "Implemented unit tests for the notifications service and attended the sprint planning session.",
      hours: 42,
      approvalStatus: LogbookApprovalStatus.APPROVED,
      supervisorComment: "Test coverage improvements were solid work.",
    },
  });

  await prisma.logbookEntry.create({
    data: {
      placementId: janePlacement.id,
      weekNumber: 3,
      dateFrom: weeksAgo(1),
      dateTo: new Date(),
      activities:
        "Started building a new endpoint for the customer self-service portal; still in code review.",
      hours: 38,
      approvalStatus: LogbookApprovalStatus.PENDING,
    },
  });

  // ---------------------------------------------------------------------
  // Assessments (Mercy's completed placement)
  // ---------------------------------------------------------------------
  console.log("Seeding assessments...");

  await prisma.assessment.create({
    data: {
      placementId: mercyPlacement.id,
      assessorType: AssessorType.ACADEMIC,
      rubricScores: {
        punctuality: 8,
        professionalism: 9,
        technicalSkill: 7,
        communication: 8,
        initiative: 7,
      },
      totalScore: 39,
      comments: "Consistent attendance and good engagement with the academic logbook reviews.",
    },
  });

  await prisma.assessment.create({
    data: {
      placementId: mercyPlacement.id,
      assessorType: AssessorType.INDUSTRY,
      rubricScores: {
        punctuality: 9,
        professionalism: 9,
        technicalSkill: 8,
        communication: 9,
        initiative: 8,
      },
      totalScore: 43,
      comments: "Mercy was a reliable team member and picked up banking systems quickly.",
    },
  });

  // ---------------------------------------------------------------------
  // Partnerships
  // ---------------------------------------------------------------------
  console.log("Seeding partnerships...");

  await prisma.partnership.create({
    data: {
      institutionId: jkuat.id,
      companyId: safaricom.id,
      status: "ACTIVE",
      startDate: weeksAgo(52),
      slotsOffered: 8,
      contactPerson: "Wanjiku Kariuki",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: uon.id,
      companyId: equityBank.id,
      status: "ACTIVE",
      startDate: weeksAgo(80),
      slotsOffered: 10,
      contactPerson: "David Mwangi",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kttc.id,
      companyId: craftSilicon.id,
      status: "PROPOSED",
      startDate: weeksAgo(1),
      slotsOffered: 3,
      contactPerson: "Faith Njoroge",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kcaMain.id,
      companyId: deloitteEA.id,
      status: "ACTIVE",
      startDate: weeksAgo(40),
      slotsOffered: 10,
      contactPerson: "Brian Kiptoo",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kcaMain.id,
      companyId: kcbBank.id,
      status: "PROPOSED",
      startDate: weeksAgo(2),
      slotsOffered: 6,
      contactPerson: "Lucy Njeri",
    },
  });

  // A few more pending proposals so both sides have something to
  // accept/decline/withdraw in the demo.
  await prisma.partnership.create({
    data: {
      institutionId: uon.id,
      companyId: twigaFoods.id,
      status: "PROPOSED",
      startDate: weeksAgo(1),
      slotsOffered: 4,
      contactPerson: "Omondi Otieno",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: jkuat.id,
      companyId: craftSilicon.id,
      status: "PROPOSED",
      startDate: weeksAgo(3),
      slotsOffered: 5,
      contactPerson: "Faith Njoroge",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kcaTown.id,
      companyId: safaricom.id,
      status: "PROPOSED",
      startDate: weeksAgo(1),
      slotsOffered: 8,
      contactPerson: "Wanjiku Kariuki",
    },
  });

  // Give the remaining campuses/institutions a partnership too, and add an
  // ENDED example so that status is represented in the demo data.
  await prisma.partnership.create({
    data: {
      institutionId: kcaKitengela.id,
      companyId: kcbBank.id,
      status: "ACTIVE",
      startDate: weeksAgo(20),
      slotsOffered: 5,
      contactPerson: "Lucy Njeri",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kcaWestern.id,
      companyId: safaricom.id,
      status: "PROPOSED",
      startDate: weeksAgo(2),
      slotsOffered: 4,
      contactPerson: "Wanjiku Kariuki",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: mombasaTti.id,
      companyId: twigaFoods.id,
      status: "PROPOSED",
      startDate: weeksAgo(1),
      slotsOffered: 3,
      contactPerson: "Omondi Otieno",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: kttc.id,
      companyId: equityBank.id,
      status: "ACTIVE",
      startDate: weeksAgo(60),
      slotsOffered: 6,
      contactPerson: "David Mwangi",
    },
  });

  await prisma.partnership.create({
    data: {
      institutionId: uon.id,
      companyId: craftSilicon.id,
      status: "ENDED",
      startDate: weeksAgo(104),
      endDate: weeksAgo(52),
      slotsOffered: 4,
      contactPerson: "Faith Njoroge",
    },
  });

  // ---------------------------------------------------------------------
  // Reviews
  // ---------------------------------------------------------------------
  console.log("Seeding reviews...");

  await prisma.review.create({
    data: {
      studentId: mercy.id,
      companyId: equityBank.id,
      rating: 4,
      comment: "Well-structured attachment with real responsibilities and a supportive supervisor.",
    },
  });

  console.log("Seed complete.");
  console.log(`All seeded accounts use the password: ${SEED_PASSWORD}`);
  console.log(`Reference institution with unverified status: ${mombasaTti.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
