import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { daysAgoIso, minutesAgoIso } from '../utils/time.js';

const BCRYPT_COST = 10;

const CATEGORIES = [
  'India',
  'World',
  'Politics',
  'Business',
  'Technology',
  'Sports',
  'Entertainment',
  'Health',
];

function resolveSeedPasswords(config = env) {
  if (config.nodeEnv !== 'production') {
    return {
      journalist: 'Journalist@123',
      publisher: 'Publisher@123',
      reader: 'Reader@123',
    };
  }

  const resolveRolePassword = (value, label) => {
    if (value) {
      return value;
    }
    const generated = crypto.randomBytes(12).toString('base64url');
    console.log(`[seed] Generated production ${label} seed password: ${generated}`);
    return generated;
  };

  return {
    journalist: resolveRolePassword(config.seedJournalistPassword, 'journalist'),
    publisher: resolveRolePassword(config.seedPublisherPassword, 'publisher'),
    reader: resolveRolePassword(config.seedReaderPassword, 'reader'),
  };
}

/**
 * Seeds the database with demo accounts, categories, articles, tags, and interactions
 * only when the users table is empty.
 */
export function seedIfEmpty(db, config = env) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) {
    return false;
  }

  const now = new Date();
  const passwords = resolveSeedPasswords(config);
  const hashes = {
    journalist: bcrypt.hashSync(passwords.journalist, BCRYPT_COST),
    publisher: bcrypt.hashSync(passwords.publisher, BCRYPT_COST),
    reader: bcrypt.hashSync(passwords.reader, BCRYPT_COST),
  };

  const runSeed = db.transaction(() => {
    const insertUser = db.prepare(`
      INSERT INTO users (user_id, username, full_name, password_hash, role, auth_provider, google_sub, email, created_at)
      VALUES (?, ?, ?, ?, ?, 'local', NULL, NULL, ?)
    `);

    const userCreatedAt = daysAgoIso(14, now);
    const users = [
      [1, 'rahul_sen', 'Rahul Sen', hashes.journalist, 'journalist'],
      [2, 'meera_das', 'Meera Das', hashes.journalist, 'journalist'],
      [3, 'editor_anita', 'Anita Ghosh', hashes.publisher, 'publisher'],
      [4, 'reader_asha', 'Asha Roy', hashes.reader, 'reader'],
      [5, 'reader_imran', 'Imran Sheikh', hashes.reader, 'reader'],
    ];
    for (const [id, username, fullName, passwordHash, role] of users) {
      insertUser.run(id, username, fullName, passwordHash, role, userCreatedAt);
    }

    const insertJournalistProfile = db.prepare(`
      INSERT INTO journalist_profiles (user_id, organisation_name, affiliation_id)
      VALUES (?, ?, ?)
    `);
    insertJournalistProfile.run(1, 'Calcutta School of Journalism', 'CSJ-2026-014');
    insertJournalistProfile.run(2, 'Eastern Media Institute', 'EMI-2026-029');

    const insertCategory = db.prepare('INSERT INTO categories (category_id, name) VALUES (?, ?)');
    CATEGORIES.forEach((name, idx) => {
      insertCategory.run(idx + 1, name);
    });

    const insertArticle = db.prepare(`
      INSERT INTO articles (
        article_id, title, content, category_id, media_link, author_id, status,
        review_note, reviewed_by, reviewed_at, submitted_at, published_at,
        deleted_at, deleted_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertTag = db.prepare('INSERT INTO article_tags (article_id, tag) VALUES (?, ?)');

    const articles = [
      {
        id: 1,
        authorId: 1,
        categoryId: 5, // Technology
        status: 'published',
        title: 'City library opens free coding lab for students',
        content:
          'The central municipal library has inaugurated a dedicated computer lab offering free weekend workshops in web basics and problem solving for high school students across the district. Volunteers from local colleges will mentor small groups twice a week. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-1.svg',
        tags: ['education', 'coding'],
        submittedAt: daysAgoIso(8.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(8.02, now),
        publishedAt: daysAgoIso(8, now),
      },
      {
        id: 2,
        authorId: 1,
        categoryId: 6, // Sports
        status: 'published',
        title: 'Local school team wins district football final',
        content:
          'Riverside High secured a narrow two-goal victory in the inter-school district championship final on Sunday afternoon after a disciplined second-half display. Supporters filled the community stadium to cheer both finalists. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-2.svg',
        tags: ['football', 'schools'],
        submittedAt: daysAgoIso(6.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(6.02, now),
        publishedAt: daysAgoIso(6, now),
      },
      {
        id: 3,
        authorId: 2,
        categoryId: 1, // India
        status: 'published',
        title: 'New cycle lanes open along the riverfront',
        content:
          'Commuters now have a continuous six-kilometre separated cycling corridor stretching along the eastern riverfront promenade, complete with solar-lit crossings and shaded rest stops near transit hubs. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-3.svg',
        tags: ['transport', 'city'],
        submittedAt: daysAgoIso(5.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(5.02, now),
        publishedAt: daysAgoIso(5, now),
      },
      {
        id: 4,
        authorId: 2,
        categoryId: 8, // Health
        status: 'published',
        title: 'Doctors share simple tips for staying healthy in monsoon',
        content:
          'Community physicians are reminding residents to boil drinking water, keep surroundings free of stagnant puddles, and seek early checkups for persistent seasonal fevers during the heavy rain months. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-4.svg',
        tags: ['monsoon', 'wellness'],
        submittedAt: daysAgoIso(4.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(4.02, now),
        publishedAt: daysAgoIso(4, now),
      },
      {
        id: 5,
        authorId: 1,
        categoryId: 4, // Business
        status: 'published',
        title: 'Small bakeries see festive-season sales rise',
        content:
          'Neighbourhood bakeries report brisk pre-orders for gift boxes and traditional sweets ahead of the upcoming festive week, with several family-run shops adding extra evening shifts to meet demand. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-5.svg',
        tags: [],
        submittedAt: daysAgoIso(3.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(3.02, now),
        publishedAt: daysAgoIso(3, now),
      },
      {
        id: 6,
        authorId: 2,
        categoryId: 2, // World
        status: 'published',
        title: 'Scientists map a new coral reef system',
        content:
          'An international marine research expedition has charted a previously undocumented deep-water coral formation using autonomous underwater cameras, revealing diverse sponge and fish habitats. (Demo content for the ONP prototype.)',
        mediaLink: '/seed-images/seed-6.svg',
        tags: ['ocean', 'science'],
        submittedAt: daysAgoIso(1.1, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(1.02, now),
        publishedAt: daysAgoIso(1, now),
      },
      {
        id: 7,
        authorId: 1,
        categoryId: 3, // Politics
        status: 'pending',
        title: 'Council debates new parking rules',
        content:
          'Municipal councillors met this week to review proposed time-limited parking zones around busy market streets, weighing merchant feedback against pedestrian safety goals. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: ['parking'],
        submittedAt: daysAgoIso(2, now),
      },
      {
        id: 8,
        authorId: 2,
        categoryId: 7, // Entertainment
        status: 'pending',
        title: 'Open-air film festival announces its lineup',
        content:
          'Organizers of the annual lakeside cinema week have unveiled a twelve-film schedule featuring restored classics, regional documentaries, and short works by student directors. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: ['film'],
        submittedAt: daysAgoIso(1, now),
      },
      {
        id: 9,
        authorId: 1,
        categoryId: 5, // Technology
        status: 'draft',
        title: 'How offline-first apps work',
        content:
          'Software engineers are increasingly designing mobile tools that store changes locally on the device and synchronize cleanly once a reliable network connection returns. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: ['offline'],
      },
      {
        id: 10,
        authorId: 2,
        categoryId: 3, // Politics
        status: 'rejected',
        title: 'Rumour roundup: unverified claims',
        content:
          'Several unconfirmed messages circulating on neighbourhood chat groups this week speculated about sudden utility tariff revisions without citing official notices. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: [],
        submittedAt: daysAgoIso(3.5, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(3.2, now),
        reviewNote: 'Claims are unverified and no sources are given. Write a new article with sources.',
      },
      {
        id: 11,
        authorId: 1,
        categoryId: 8, // Health
        status: 'modification_required',
        title: 'Seasonal flu: what to know',
        content:
          'Public clinics are preparing for the annual rise in respiratory visits by extending morning hours and stocking recommended seasonal vaccines for older adults. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: ['flu'],
        submittedAt: daysAgoIso(2.5, now),
        reviewedBy: 3,
        reviewedAt: daysAgoIso(2.2, now),
        reviewNote: 'Please add a source for the vaccination figures and shorten the introduction.',
      },
      {
        id: 12,
        authorId: 2,
        categoryId: 6, // Sports
        status: 'deleted',
        title: 'Match report withdrawn after correction',
        content:
          'An early summary of the regional athletics meet has been withdrawn pending verification of the official timing sheet from the track referees. (Demo content for the ONP prototype.)',
        mediaLink: null,
        tags: [],
        deletedBy: 2,
        deletedAt: daysAgoIso(0.5, now),
      },
    ];

    for (const a of articles) {
      const createdAt = daysAgoIso(10, now);
      // updated_at strictly ascending by id
      const updatedAt = minutesAgoIso((13 - a.id) * 10, now);

      insertArticle.run(
        a.id,
        a.title,
        a.content,
        a.categoryId,
        a.mediaLink ?? null,
        a.authorId,
        a.status,
        a.reviewNote ?? null,
        a.reviewedBy ?? null,
        a.reviewedAt ?? null,
        a.submittedAt ?? null,
        a.publishedAt ?? null,
        a.deletedAt ?? null,
        a.deletedBy ?? null,
        createdAt,
        updatedAt
      );

      for (const tag of a.tags) {
        insertTag.run(a.id, tag);
      }
    }

    const insertInteraction = db.prepare(`
      INSERT INTO interactions (article_id, user_id, type, comment_text, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Likes: article 1 (asha=4, imran=5), article 3 (imran=5)
    insertInteraction.run(1, 4, 'like', null, daysAgoIso(7, now));
    insertInteraction.run(1, 5, 'like', null, daysAgoIso(6.5, now));
    insertInteraction.run(3, 5, 'like', null, daysAgoIso(4, now));

    // Shares: article 1 (asha twice, imran once), article 3 (asha once)
    insertInteraction.run(1, 4, 'share', null, daysAgoIso(7, now));
    insertInteraction.run(1, 4, 'share', null, daysAgoIso(5, now));
    insertInteraction.run(1, 5, 'share', null, daysAgoIso(4, now));
    insertInteraction.run(3, 4, 'share', null, daysAgoIso(4.2, now));

    // Comments: article 1 (12 alternating asha & imran)
    const article1Comments = [
      'Great initiative for local students.',
      'My younger brother is excited to join this weekend.',
      'Free access to computers makes a huge difference.',
      'Thank you to the college mentors volunteering their time.',
      'Will there be beginner sessions for middle schoolers too?',
      'Yes, the notice board mentioned Saturday morning slots.',
      'The library reading room looks much brighter now.',
      'I hope more neighbourhood branches add labs like this.',
      'Registration was quick and straightforward at the desk.',
      'Looking forward to seeing student projects next month.',
      'Clear and helpful reporting on a positive community effort.',
      'Sharing this with our parent group right away.',
    ];
    article1Comments.forEach((text, index) => {
      const userId = index % 2 === 0 ? 4 : 5;
      const createdAt = daysAgoIso(7.5 - index * 0.5, now);
      insertInteraction.run(1, userId, 'comment', text, createdAt);
    });

    // Article 2: 1 comment (imran)
    insertInteraction.run(
      2,
      5,
      'comment',
      'What a memorable finish for the school squad.',
      daysAgoIso(5.5, now)
    );

    // Article 3: 2 comments (asha, imran)
    insertInteraction.run(
      3,
      4,
      'comment',
      'Rode along the riverfront this morning and the path feels very safe.',
      daysAgoIso(4.5, now)
    );
    insertInteraction.run(
      3,
      5,
      'comment',
      'The shaded rest stops are a thoughtful touch.',
      daysAgoIso(4.1, now)
    );
  });

  runSeed();
  return true;
}
