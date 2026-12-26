import { PrismaService } from '@/core/prisma/prisma.service';
import { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { Config } from '@/shared/config/config.service';
import {
  createDemoKvintets,
  createDemoProfiles,
  type DemoMember,
} from './create-demo-kvintets';
import { createUser } from './create-user';

export const seedDatabase = async (
  prisma: PrismaService,
  config: Config,
  betterAuth: BetterAuth,
): Promise<void> => {
  const auth = betterAuth;

  // `pnpm dev` runs the seed on every start, so never clobber a database that
  // already has data — that would delete the account you just made.
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log(
      `Database already has ${existingUsers} user(s) — skipping seed. ` +
        'Run `pnpm backend db:reset` to wipe and start over.',
    );
    return;
  }

  // Drop existing database data from all tables
  try {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "session", "account", "verification", "user", "kvintet" RESTART IDENTITY CASCADE;',
    );
  } catch (error) {
    console.error('Error truncating tables:', error);
  }

  console.log('Creating superadmin user');

  // Create a superadmin user. This should be delete in prod app
  await createUser(prisma, auth, {
    email: config.superadminEmail,
    password: config.superadminPassword,
    name: 'Admin (Delete in Prod)',
    username: 'superadmin',
    role: 'admin',
  });

  // Survives the truncate above, so it is only filled in once.
  await prisma.partnerVenue.upsert({
    where: { id: 'demo-cafe-lajka' },
    update: {},
    create: {
      id: 'demo-cafe-lajka',
      name: 'Café Lajka',
      type: 'CAFE',
      features: 'Big tables for five · Wi-Fi and sockets · Quiet back room',
      openingHours: 'Mon–Fri 8:00–22:00, Sat–Sun 9:00–20:00',
      address: 'Sokolovská 87, Praha 8 – Karlín',
      latitude: 50.0921,
      longitude: 14.4507,
      nearestStop: '4 min from Křižíkova',
      offer: '−15 % on drinks',
      monthlyFee: 1500,
    },
  });

  console.log('Creating example users');

  const jan = await createUser(prisma, auth, {
    email: 'jan.novak@example.com',
    password: 'passwordos',
    name: 'Jan Novák',
    username: 'JanNovak',
  });

  const petra = await createUser(prisma, auth, {
    email: 'petra.svobodova@example.com',
    password: 'passwordos',
    name: 'Petra Svobodová',
    username: 'PetraSvobodova',
  });

  const tomas = await createUser(prisma, auth, {
    email: 'tomas.dvorak@example.com',
    password: 'passwordos',
    name: 'Tomáš Dvořák',
    username: 'TomasDvorak',
  });

  const eva = await createUser(prisma, auth, {
    email: 'eva.cerna@example.com',
    password: 'passwordos',
    name: 'Eva Černá',
    username: 'EvaCerna',
  });

  // One more kvintet owner per category, so the feed's category filter has something to show.
  const lucie = await createUser(prisma, auth, {
    email: 'lucie.prochazkova@example.com',
    password: 'passwordos',
    name: 'Lucie Procházková',
    username: 'LucieProchazkova',
  });

  const martin = await createUser(prisma, auth, {
    email: 'martin.kucera@example.com',
    password: 'passwordos',
    name: 'Martin Kučera',
    username: 'MartinKucera',
  });

  const katerina = await createUser(prisma, auth, {
    email: 'katerina.vesela@example.com',
    password: 'passwordos',
    name: 'Kateřina Veselá',
    username: 'KaterinaVesela',
  });

  // The fourth member of the AI kvintet, so it can already be voted to start.
  const ondrej = await createUser(prisma, auth, {
    email: 'ondrej.marek@example.com',
    password: 'passwordos',
    name: 'Ondřej Marek',
    username: 'OndrejMarek',
  });

  // Five members of an already running kvintet: sign in as any of them.
  const [anna, jakub, david, dana, filip] = await Promise.all(
    [
      ['Anna Horáková', 'AnnaHorakova', 'anna.horakova@example.com'],
      ['Jakub Beneš', 'JakubBenes', 'jakub.benes@example.com'],
      ['David Král', 'DavidKral', 'david.kral@example.com'],
      ['Dana Pokorná', 'DanaPokorna', 'dana.pokorna@example.com'],
      ['Filip Němec', 'FilipNemec', 'filip.nemec@example.com'],
    ].map(([name, username, email]) =>
      createUser(prisma, auth, {
        email,
        password: 'passwordos',
        name,
        username,
      }),
    ),
  );

  // Onboarded but in no kvintet, so these accounts see the full feed.
  const feedUsers: (Omit<DemoMember, 'userId'> & {
    name: string;
    username: string;
    email: string;
  })[] = [
    {
      name: 'Lenka Malá',
      username: 'LenkaMala',
      email: 'lenka.mala@example.com',
      position: 'project-manager',
      roles: ['project-manager'],
      meetingFrequency: 'WEEKLY',
      teach: ['agile', 'leadership'],
      learn: ['python'],
      interests: ['yoga'],
    },
    {
      name: 'Nathan Němec',
      username: 'NathanNemec',
      email: 'nathan.nemec@example.com',
      position: 'data-engineer',
      roles: ['data-engineer'],
      meetingFrequency: 'BIWEEKLY',
      teach: ['postgresql', 'python'],
      learn: ['kubernetes'],
      interests: ['gaming'],
    },
    {
      name: 'Martin Bambas',
      username: 'MartinBambas',
      email: 'martin.bambas@example.com',
      position: 'backend-developer',
      roles: ['backend-developer'],
      meetingFrequency: 'WEEKLY',
      teach: ['nestjs', 'typescript'],
      learn: ['terraform'],
      interests: ['cycling'],
    },
    {
      name: 'Dominik Šimon',
      username: 'DominikSimon',
      email: 'dominik.simon@example.com',
      position: 'ux-ui-designer',
      roles: ['ux-ui-designer'],
      meetingFrequency: 'BIWEEKLY',
      teach: ['figma', 'ux-design'],
      learn: ['react'],
      interests: ['photography'],
      availability: { weekdays: true, mornings: true },
      expectations: ['share_knowledge', 'meet_people'],
    },
    {
      name: 'Petr Mráček',
      username: 'PetrMracek',
      email: 'petr.mracek@example.com',
      position: 'security-engineer',
      roles: ['security-engineer'],
      meetingFrequency: 'MONTHLY',
      teach: ['cybersecurity', 'linux'],
      learn: ['public-speaking'],
      interests: ['bouldering'],
      place: 'brno',
      availability: { weekends: true, afternoons: true },
    },
    {
      name: 'David Vokurka',
      username: 'DavidVokurka',
      email: 'david.vokurka@example.com',
      position: 'product-manager',
      roles: ['product-manager'],
      meetingFrequency: 'WEEKLY',
      teach: ['product-strategy', 'roadmapping'],
      learn: ['sql'],
      interests: ['coffee'],
    },
  ];
  await createDemoProfiles(
    prisma,
    await Promise.all(
      feedUsers.map(async ({ name, username, email, ...profile }) => {
        const user = await createUser(prisma, auth, {
          email,
          password: 'passwordos',
          name,
          username,
        });
        return { ...profile, userId: user.id };
      }),
    ),
  );

  console.log('Creating demo kvintets');

  await createDemoKvintets(prisma, [
    {
      title: 'Using AI at work – what really works',
      description:
        'We bring one real task from our week, try it with an AI assistant together and compare notes: which prompts saved time, where it made things up, and what we would never hand over to it. No hype, no slides, just honest examples and a shared list of what works.',
      categories: ['software-development', 'data-ai'],
      members: [
        {
          userId: jan.id,
          position: 'backend-developer',
          meetingFrequency: 'BIWEEKLY',
          teach: ['python', 'sql'],
          learn: ['ux-design'],
          interests: ['startups'],
        },
        {
          userId: petra.id,
          position: 'data-analyst',
          meetingFrequency: 'BIWEEKLY',
          teach: ['statistics'],
          learn: ['public-speaking'],
          interests: ['running'],
        },
        {
          userId: tomas.id,
          position: 'product-manager',
          meetingFrequency: 'BIWEEKLY',
          teach: ['roadmapping'],
          learn: ['negotiation'],
          interests: ['board-games'],
        },
        {
          userId: ondrej.id,
          position: 'consultant',
          meetingFrequency: 'BIWEEKLY',
          teach: ['sql'],
          learn: ['python'],
          interests: ['cycling'],
        },
      ],
      // Two of four have agreed, so the vote progress is visible.
      votes: 2,
    },
    {
      title: 'From Excel to Python',
      description:
        'Turning spreadsheet habits into small Python scripts, one report at a time.',
      categories: ['data-ai', 'business'],
      members: [
        {
          userId: eva.id,
          position: 'accountant',
          meetingFrequency: 'WEEKLY',
          teach: ['excel'],
          learn: ['python'],
          interests: ['hiking'],
        },
      ],
    },
    {
      title: 'Spanish conversation over lunch',
      description:
        'Relaxed Spanish practice for A2–B1 speakers. No grammar drills, just talking.',
      categories: ['languages'],
      members: [
        {
          userId: lucie.id,
          position: 'copywriter',
          meetingFrequency: 'WEEKLY',
          teach: ['copywriting'],
          learn: ['spanish'],
          interests: ['travel'],
          place: 'brno',
          availability: { weekends: true, mornings: true },
        },
      ],
    },
    {
      title: 'Negotiating your first client deal',
      description:
        'Role-play pricing talks and swap stories from real negotiations.',
      categories: ['business'],
      members: [
        {
          userId: martin.id,
          position: 'entrepreneur',
          meetingFrequency: 'BIWEEKLY',
          teach: ['startups'],
          learn: ['negotiation'],
          interests: ['running'],
          availability: { weekdays: true, mornings: true },
          expectations: ['solve_problem'],
        },
      ],
    },
    {
      title: 'Cooking together on Sundays',
      description:
        'Each month one of us picks a cuisine and we cook it together.',
      categories: ['leisure'],
      members: [
        {
          userId: katerina.id,
          position: 'graphic-designer',
          meetingFrequency: 'MONTHLY',
          teach: ['cooking'],
          learn: ['music'],
          interests: ['board-games'],
          place: 'brno',
          radiusKm: 60,
          availability: { weekends: true, afternoons: true },
          expectations: ['meet_people'],
        },
      ],
    },
    {
      title: 'Frontend craft circle',
      description: 'Code reviews, small UI experiments and accessibility tips.',
      categories: ['software-development'],
      active: true,
      votes: 5,
      // Dana has read the first two lines, so she sees "2 new" next to "Open chat" (and
      // Filip, who has read four, sees "1 new").
      chat: [
        {
          from: 2,
          body: 'Hi everyone! Great that there are five of us. When would suit you for the first meeting?',
          minutesAgo: 1500,
        },
        {
          from: 1,
          body: 'Thursday evening works for me. How about Café Lajka in Karlín?',
          minutesAgo: 1440,
        },
        {
          from: 4,
          body: "Thursday is perfect. I'll book a table for five at 18:30.",
          minutesAgo: 1380,
        },
        { from: 3, body: 'Count me in.', minutesAgo: 1300 },
        {
          from: 2,
          body: "I'll bring a few examples of tools that work for us.",
          minutesAgo: 10,
        },
      ],
      readCounts: { 3: 2, 4: 4 },
      members: [
        {
          userId: anna.id,
          position: 'frontend-developer',
          meetingFrequency: 'WEEKLY',
          teach: ['react'],
          learn: ['ux-design'],
          interests: ['coffee'],
        },
        {
          userId: jakub.id,
          position: 'fullstack-developer',
          meetingFrequency: 'WEEKLY',
          teach: ['typescript'],
          learn: ['docker'],
          interests: ['cycling'],
        },
        {
          userId: david.id,
          position: 'tech-lead',
          meetingFrequency: 'WEEKLY',
          teach: ['git'],
          learn: ['public-speaking'],
          interests: ['reading'],
        },
        {
          userId: dana.id,
          position: 'ui-designer',
          meetingFrequency: 'WEEKLY',
          teach: ['figma'],
          learn: ['html-css'],
          interests: ['photography'],
        },
        {
          userId: filip.id,
          position: 'devops-engineer',
          meetingFrequency: 'WEEKLY',
          teach: ['docker'],
          learn: ['react'],
          interests: ['running'],
        },
      ],
    },
  ]);

  // Fillers so the feed has enough cards to judge the grid: every category, one to four members,
  // short and long titles and descriptions. Nobody signs in as these people.
  console.log('Creating feed filler kvintets');

  const fillerNames = [
    ['Barbora Němcová', 'BarboraNemcova'],
    ['Tomáš Kovář', 'TomasKovar'],
    ['Veronika Krátká', 'VeronikaKratka'],
    ['Michal Procházka', 'MichalProchazka'],
    ['Adéla Havlová', 'AdelaHavlova'],
    ['Radek Fiala', 'RadekFiala'],
    ['Simona Kolářová', 'SimonaKolarova'],
    ['Lukáš Urban', 'LukasUrban'],
    ['Klára Vacková', 'KlaraVackova'],
    ['Štěpán Černý', 'StepanCerny'],
    ['Markéta Sedláčková', 'MarketaSedlackova'],
    ['Vojtěch Hájek', 'VojtechHajek'],
    ['Nikola Jelínková', 'NikolaJelinkova'],
    ['Patrik Zeman', 'PatrikZeman'],
    ['Eliška Navrátilová', 'EliskaNavratilova'],
    ['Jiří Kopecký', 'JiriKopecky'],
    ['Hana Blažková', 'HanaBlazkova'],
    ['Ondřej Doležal', 'OndrejDolezal'],
    ['Tereza Poláková', 'TerezaPolakova'],
    ['Filip Mareš', 'FilipMares'],
    ['Alena Kučerová', 'AlenaKucerova'],
    ['Daniel Soukup', 'DanielSoukup'],
  ];
  const fillers = await Promise.all(
    fillerNames.map(([name, username]) =>
      createUser(prisma, auth, {
        email: `${username.toLowerCase()}@example.com`,
        password: 'passwordos',
        name,
        username,
      }),
    ),
  );
  let next = 0;
  // The next `count` filler users as members; `base` is what they all have in common.
  const crew = (
    count: number,
    base: Pick<DemoMember, 'meetingFrequency'> & Partial<DemoMember>,
    people: Pick<DemoMember, 'position' | 'teach' | 'learn' | 'interests'>[],
  ): DemoMember[] =>
    people.slice(0, count).map((person) => ({
      ...base,
      ...person,
      userId: fillers[next++].id,
    }));

  await createDemoKvintets(prisma, [
    {
      title: 'Kubernetes without tears',
      description:
        'Small clusters, real deployments and the mistakes we made the first time. We work through one manifest each session and keep a shared cheat sheet.',
      categories: ['cloud-security', 'software-development'],
      members: crew(2, { meetingFrequency: 'BIWEEKLY' }, [
        {
          position: 'devops-engineer',
          teach: ['docker'],
          learn: ['kubernetes'],
          interests: ['cycling'],
        },
        {
          position: 'backend-developer',
          teach: ['nestjs'],
          learn: ['terraform'],
          interests: ['coffee'],
        },
      ]),
    },
    {
      title: 'Design critique over coffee',
      description:
        'Bring one screen you are unsure about. We give kind, specific feedback and leave with a list of small fixes.',
      categories: ['design-product'],
      members: crew(3, { meetingFrequency: 'WEEKLY' }, [
        {
          position: 'ux-ui-designer',
          teach: ['figma'],
          learn: ['react'],
          interests: ['photography'],
        },
        {
          position: 'graphic-designer',
          teach: ['ux-design'],
          learn: ['html-css'],
          interests: ['coffee'],
        },
        {
          position: 'product-manager',
          teach: ['roadmapping'],
          learn: ['figma'],
          interests: ['reading'],
        },
      ]),
    },
    {
      title: 'Public speaking without stress',
      description: 'Short talks, kind feedback, no slides required.',
      categories: ['personal-development'],
      members: crew(4, { meetingFrequency: 'MONTHLY' }, [
        {
          position: 'sales-representative',
          teach: ['negotiation'],
          learn: ['public-speaking'],
          interests: ['yoga'],
        },
        {
          position: 'ux-ui-designer',
          teach: ['figma'],
          learn: ['public-speaking'],
          interests: ['reading'],
        },
        {
          position: 'project-manager',
          teach: ['leadership'],
          learn: ['public-speaking'],
          interests: ['running'],
        },
        {
          position: 'backend-developer',
          teach: ['git'],
          learn: ['public-speaking'],
          interests: ['board-games'],
        },
      ]),
    },
    {
      title: 'Cheap cloud, safe cloud',
      description:
        'Keeping cloud bills small without skipping security basics.',
      categories: ['cloud-security'],
      members: crew(2, { meetingFrequency: 'BIWEEKLY' }, [
        {
          position: 'security-engineer',
          teach: ['cybersecurity'],
          learn: ['terraform'],
          interests: ['bouldering'],
        },
        {
          position: 'devops-engineer',
          teach: ['linux'],
          learn: ['cybersecurity'],
          interests: ['gaming'],
        },
      ]),
    },
    {
      title: 'Saturday hikes near Prague',
      description: 'Easy half-day hikes, a pub at the end.',
      categories: ['leisure'],
      members: crew(
        3,
        {
          meetingFrequency: 'BIWEEKLY',
          availability: { weekends: true, mornings: true },
        },
        [
          {
            position: 'teacher',
            teach: ['hiking'],
            learn: ['photography'],
            interests: ['travel'],
          },
          {
            position: 'graphic-designer',
            teach: ['photography'],
            learn: ['cooking'],
            interests: ['hiking'],
          },
          {
            position: 'data-analyst',
            teach: ['sql'],
            learn: ['hiking'],
            interests: ['cycling'],
          },
        ],
      ),
    },
    {
      title: 'Learning French one aperitif at a time',
      description:
        'Beginners welcome. Ten minutes of grammar, the rest is talking about food, trips and anything else we can say.',
      categories: ['languages', 'leisure'],
      members: crew(1, { meetingFrequency: 'WEEKLY' }, [
        {
          position: 'copywriter',
          teach: ['copywriting'],
          learn: ['french'],
          interests: ['cooking'],
        },
      ]),
    },
    {
      title: 'Data storytelling for non-analysts',
      description:
        'Turn a spreadsheet into one clear chart and one honest sentence. We practise on real numbers from our own jobs.',
      categories: ['data-ai', 'business'],
      members: crew(4, { meetingFrequency: 'WEEKLY' }, [
        {
          position: 'data-analyst',
          teach: ['sql'],
          learn: ['public-speaking'],
          interests: ['reading'],
        },
        {
          position: 'accountant',
          teach: ['excel'],
          learn: ['python'],
          interests: ['hiking'],
        },
        {
          position: 'marketing-specialist',
          teach: ['copywriting'],
          learn: ['sql'],
          interests: ['coffee'],
        },
        {
          position: 'project-manager',
          teach: ['agile'],
          learn: ['excel'],
          interests: ['yoga'],
        },
      ]),
    },
    {
      title: 'Starting a side business while employed',
      description: 'Honest talk about time, money and the first customer.',
      categories: ['business', 'personal-development'],
      members: crew(1, { meetingFrequency: 'MONTHLY' }, [
        {
          position: 'entrepreneur',
          teach: ['startups'],
          learn: ['negotiation'],
          interests: ['running'],
        },
      ]),
    },
    {
      title: 'Rust for curious TypeScript developers',
      description:
        'We read the book together, one chapter every two weeks, and build a small command line tool as we go.',
      categories: ['software-development'],
      members: crew(2, { meetingFrequency: 'BIWEEKLY' }, [
        {
          position: 'fullstack-developer',
          teach: ['typescript'],
          learn: ['rust'],
          interests: ['gaming'],
        },
        {
          position: 'backend-developer',
          teach: ['postgresql'],
          learn: ['rust'],
          interests: ['cycling'],
        },
      ]),
    },
  ]);

  // Edge cases for the layout: the longest title and description the form allows, a single word
  // that cannot wrap, the shortest ones, line breaks and unicode, three long category names and
  // members with very long names and roles. Remove before a real pilot.
  console.log('Creating edge-case kvintets');

  const edgeNames = [
    [
      'Bartholomeus-Maximilian Vandenbergh-Oosterhuis',
      'BartholomeusVandenberghOo',
    ],
    [
      'Wolfeschlegelsteinhausenbergerdorff Junior',
      'WolfeschlegelsteinhausenJr',
    ],
    ['Ng', 'ng_edge'],
    ['Ælfwynn Þórsdóttir-Øverland', 'AelfwynnThorsdottirOv'],
    [
      'Maria de la Concepción Fernández de Córdoba y Alvarez',
      'MariaConcepcionFernandez',
    ],
    ['Zdeněk Přibyslavský-Žlutohorský', 'ZdenekPribyslavskyZlut'],
    ['Li', 'li_x'],
    [
      'Alexandra Katharina von Hohenzollern-Sigmaringen',
      'AlexandraKatharinaHohenz',
    ],
    ['Jan', 'jan_edge'],
    ['Přemysl Otakar Šťastný Žižka z Trocnova', 'PremyslOtakarSZizka'],
    ['Kvetoslava Šťavnatá', 'KvetoslavaStavnata'],
    ['Radomír Žák', 'RadomirZak'],
    ['Dobromila Čermáková', 'DobromilaCermakova'],
    ['Ctibor Vlček', 'CtiborVlcek'],
  ];
  const edgeUsers = await Promise.all(
    edgeNames.map(([name, username]) =>
      createUser(prisma, auth, {
        email: `${username.toLowerCase()}@example.com`,
        password: 'passwordos',
        name,
        username,
      }),
    ),
  );
  let edgeNext = 0;
  const edgeCrew = (
    base: Pick<DemoMember, 'meetingFrequency'> & Partial<DemoMember>,
    people: Pick<DemoMember, 'position' | 'teach' | 'learn' | 'interests'>[],
  ): DemoMember[] =>
    people.map((person) => ({
      ...base,
      ...person,
      userId: edgeUsers[edgeNext++].id,
    }));

  await createDemoKvintets(prisma, [
    {
      title:
        'Learning to run a calm, honest and genuinely useful retrospective with a team that has never agreed on anything at all',
      description:
        'We meet to practise the hard parts of facilitation: opening a session so quiet people speak, closing a loop on action items that everyone forgets, handling the one person who dominates, and writing notes that someone actually reads a week later. Bring one real case.',
      categories: ['cloud-security', 'design-product', 'personal-development'],
      members: edgeCrew({ meetingFrequency: 'BIWEEKLY' }, [
        {
          position: 'machine-learning-engineer',
          teach: ['python'],
          learn: ['public-speaking'],
          interests: ['hiking'],
        },
        {
          position: 'sre',
          teach: ['kubernetes'],
          learn: ['leadership'],
          interests: ['cycling'],
        },
        {
          position: 'entrepreneur',
          teach: ['startups'],
          learn: ['negotiation'],
          interests: ['coffee'],
        },
      ]),
    },
    {
      title:
        'SupercalifragilisticexpialidociousSupercalifragilisticexpialidociousSupercalifragilisticexpialidociousSupercalifragilist',
      description:
        'PneumonoultramicroscopicsilicovolcanoconiosisPneumonoultramicroscopicsilicovolcanoconiosisPneumonoultramicroscopicsilicovolcanoconiosisPneumonoultramicroscopicsilicovolcanoconiosisPneumonoultramicroscopicsilicovolcanoconiosisPneumonoultramicroscopicsilicovolcanoconiosisPneumonoul',
      categories: ['software-development', 'data-ai', 'business'],
      members: edgeCrew({ meetingFrequency: 'MONTHLY' }, [
        {
          position:
            'systems-administrator, cloud-architect, security-engineer, devops-engineer',
          teach: ['linux'],
          learn: ['terraform'],
          interests: ['gaming'],
        },
      ]),
    },
    {
      title: 'Go',
      description: 'Ten chars.',
      categories: ['leisure'],
      members: edgeCrew({ meetingFrequency: 'WEEKLY' }, [
        {
          position: 'qa-engineer',
          teach: ['git'],
          learn: ['cooking'],
          interests: ['reading'],
        },
        {
          position: 'ux-designer',
          teach: ['figma'],
          learn: ['sql'],
          interests: ['yoga'],
        },
      ]),
    },
    {
      title: 'Line breaks, ünïcödé & emoji 🚀 in the description',
      description:
        'First line of the description.\n\nSecond paragraph with ünïcödé, diacritics (ěščřžýáíé) and an emoji 🚀.\nThird paragraph that keeps going so that the clamp has to cut it and a Show more button must appear for the reader to expand it fully.',
      categories: ['languages', 'personal-development'],
      members: edgeCrew({ meetingFrequency: 'WEEKLY' }, [
        {
          position: 'copywriter',
          teach: ['copywriting'],
          learn: ['german'],
          interests: ['travel'],
        },
        {
          position: 'teacher',
          teach: ['spanish'],
          learn: ['french'],
          interests: ['reading'],
        },
        {
          position: 'researcher',
          teach: ['english'],
          learn: ['spanish'],
          interests: ['music'],
        },
        {
          position: 'copywriter',
          teach: ['copywriting'],
          learn: ['german'],
          interests: ['board-games'],
        },
      ]),
    },
    {
      // Four of five seats taken, so a single free seat is left to read "+ 1 free seat".
      title: 'Almost full: one seat left',
      description:
        'Everyone here has a very long name, but the feed never shows names.',
      categories: ['business'],
      members: edgeCrew({ meetingFrequency: 'BIWEEKLY' }, [
        {
          position: 'sales-representative',
          teach: ['negotiation'],
          learn: ['excel'],
          interests: ['running'],
        },
        {
          position: 'marketing-specialist',
          teach: ['copywriting'],
          learn: ['sql'],
          interests: ['coffee'],
        },
        {
          position: 'accountant',
          teach: ['excel'],
          learn: ['negotiation'],
          interests: ['hiking'],
        },
        {
          position: 'project-manager',
          teach: ['agile'],
          learn: ['startups'],
          interests: ['yoga'],
        },
      ]),
    },
  ]);
};
