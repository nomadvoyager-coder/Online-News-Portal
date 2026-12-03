/**
 * Formats an article excerpt: first 200 chars of content, line breaks turned into spaces,
 * trimmed, with "…" appended if truncated.
 */
export function formatExcerpt(content) {
  const normalized = String(content).replace(/\r\n|\r|\n/g, ' ').trim();
  if (normalized.length <= 200) {
    return normalized;
  }
  return `${normalized.slice(0, 200).trimEnd()}…`;
}

export function getTagsMap(db, articleIds) {
  const map = new Map();
  if (articleIds.length === 0) {
    return map;
  }
  const placeholders = articleIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT article_id, tag
       FROM article_tags
       WHERE article_id IN (${placeholders})
       ORDER BY rowid ASC`
    )
    .all(...articleIds);

  for (const row of rows) {
    const list = map.get(row.article_id) || [];
    list.push(row.tag);
    map.set(row.article_id, list);
  }
  return map;
}

export function getInteractionCountsMap(db, articleIds) {
  const map = new Map();
  if (articleIds.length === 0) {
    return map;
  }
  const placeholders = articleIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT article_id, type, COUNT(*) AS cnt
       FROM interactions
       WHERE article_id IN (${placeholders})
       GROUP BY article_id, type`
    )
    .all(...articleIds);

  for (const row of rows) {
    const counts = map.get(row.article_id) || { like: 0, comment: 0, share: 0 };
    counts[row.type] = row.cnt;
    map.set(row.article_id, counts);
  }
  return map;
}

function formatOwnerArticle(row, tags, counts, includeContent) {
  const base = {
    article_id: row.article_id,
    title: row.title,
  };

  if (includeContent) {
    base.content = row.content;
  } else {
    base.excerpt = formatExcerpt(row.content);
  }

  return {
    ...base,
    category_id: row.category_id,
    category: {
      category_id: row.category_id,
      name: row.category_name,
    },
    media_link: row.media_link ?? null,
    tags,
    status: row.status,
    review_note: row.review_note ?? null,
    reviewed_at: row.reviewed_at ?? null,
    submitted_at: row.submitted_at ?? null,
    published_at: row.published_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    like_count: counts.like,
    comment_count: counts.comment,
    share_count: counts.share,
  };
}

function formatQueueItem(row, tags) {
  return {
    article_id: row.article_id,
    title: row.title,
    excerpt: formatExcerpt(row.content),
    category: {
      category_id: row.category_id,
      name: row.category_name,
    },
    author: {
      user_id: row.author_id,
      full_name: row.author_name,
      organisation_name: row.organisation_name ?? null,
      affiliation_id: row.affiliation_id ?? null,
    },
    tags,
    media_link: row.media_link ?? null,
    submitted_at: row.submitted_at ?? null,
  };
}

function formatReviewArticle(row, tags, includeReviewMeta = false) {
  const result = {
    ...formatQueueItem(row, tags),
    content: row.content,
    status: row.status,
    published_at: row.published_at ?? null,
  };
  if (includeReviewMeta) {
    result.review_note = row.review_note ?? null;
    result.reviewed_at = row.reviewed_at ?? null;
  }
  return result;
}

function replaceArticleTags(db, articleId, tags) {
  db.prepare('DELETE FROM article_tags WHERE article_id = ?').run(articleId);
  if (tags.length === 0) {
    return;
  }
  const insertTag = db.prepare('INSERT INTO article_tags (article_id, tag) VALUES (?, ?)');
  for (const tag of tags) {
    insertTag.run(articleId, tag);
  }
}

export const articleRepository = {
  categoryExists(db, categoryId) {
    const row = db
      .prepare('SELECT category_id FROM categories WHERE category_id = ?')
      .get(categoryId);
    return Boolean(row);
  },

  findRawById(db, articleId) {
    return (
      db
        .prepare(
          `SELECT a.*, c.name AS category_name, u.full_name AS author_name,
                  jp.organisation_name, jp.affiliation_id
           FROM articles a
           JOIN categories c ON c.category_id = a.category_id
           JOIN users u ON u.user_id = a.author_id
           LEFT JOIN journalist_profiles jp ON jp.user_id = u.user_id
           WHERE a.article_id = ?`
        )
        .get(articleId) || null
    );
  },

  createDraft(db, { title, content, category_id, media_link, author_id, tags, now }) {
    const tx = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO articles
             (title, content, category_id, media_link, author_id, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)`
        )
        .run(title, content, category_id, media_link, author_id, now, now);

      const articleId = Number(info.lastInsertRowid);
      replaceArticleTags(db, articleId, tags);
      return articleId;
    });

    return tx();
  },

  updateEditable(db, { articleId, title, content, category_id, media_link, tags, now }) {
    const tx = db.transaction(() => {
      const info = db
        .prepare(
          `UPDATE articles
           SET title = ?, content = ?, category_id = ?, media_link = ?, updated_at = ?
           WHERE article_id = ? AND status IN ('draft', 'modification_required')`
        )
        .run(title, content, category_id, media_link, now, articleId);

      if (info.changes === 0) {
        return false;
      }

      replaceArticleTags(db, articleId, tags);
      return true;
    });

    return tx();
  },

  submit(db, articleId, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'pending', submitted_at = ?, updated_at = ?
         WHERE article_id = ? AND status IN ('draft', 'modification_required')`
      )
      .run(now, now, articleId);
    return info.changes > 0;
  },

  recall(db, articleId, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'draft', submitted_at = NULL, updated_at = ?
         WHERE article_id = ? AND status = 'pending'`
      )
      .run(now, articleId);
    return info.changes > 0;
  },

  softDeleteByJournalist(db, articleId, userId, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'deleted', deleted_at = ?, deleted_by = ?, updated_at = ?
         WHERE article_id = ? AND status <> 'deleted'`
      )
      .run(now, userId, now, articleId);
    return info.changes > 0;
  },

  accept(db, articleId, publisherId, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'published',
             published_at = ?,
             reviewed_by = ?,
             reviewed_at = ?,
             review_note = NULL,
             updated_at = ?
         WHERE article_id = ? AND status = 'pending'`
      )
      .run(now, publisherId, now, now, articleId);
    return info.changes > 0;
  },

  reject(db, articleId, publisherId, reason, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'rejected',
             review_note = ?,
             reviewed_by = ?,
             reviewed_at = ?,
             updated_at = ?
         WHERE article_id = ? AND status = 'pending'`
      )
      .run(reason, publisherId, now, now, articleId);
    return info.changes > 0;
  },

  requestChanges(db, articleId, publisherId, comment, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'modification_required',
             review_note = ?,
             reviewed_by = ?,
             reviewed_at = ?,
             updated_at = ?
         WHERE article_id = ? AND status = 'pending'`
      )
      .run(comment, publisherId, now, now, articleId);
    return info.changes > 0;
  },

  softDeleteByPublisher(db, articleId, publisherId, now) {
    const info = db
      .prepare(
        `UPDATE articles
         SET status = 'deleted', deleted_at = ?, deleted_by = ?, updated_at = ?
         WHERE article_id = ? AND status = 'published'`
      )
      .run(now, publisherId, now, articleId);
    return info.changes > 0;
  },

  getOwnerArticle(db, articleId) {
    const row = this.findRawById(db, articleId);
    if (!row) {
      return null;
    }
    const tags = getTagsMap(db, [articleId]).get(articleId) || [];
    const counts = getInteractionCountsMap(db, [articleId]).get(articleId) || {
      like: 0,
      comment: 0,
      share: 0,
    };
    return formatOwnerArticle(row, tags, counts, true);
  },

  listByAuthor(db, { authorId, status, page, limit }) {
    const params = [authorId];
    let where = "a.author_id = ? AND a.status <> 'deleted'";
    if (status) {
      where += ' AND a.status = ?';
      params.push(status);
    }

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM articles a WHERE ${where}`)
      .get(...params);
    const total = countRow ? countRow.total : 0;

    const offset = (page - 1) * limit;
    const rows = db
      .prepare(
        `SELECT a.*, c.name AS category_name
         FROM articles a
         JOIN categories c ON c.category_id = a.category_id
         WHERE ${where}
         ORDER BY a.updated_at DESC, a.article_id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    const ids = rows.map((r) => r.article_id);
    const tagsMap = getTagsMap(db, ids);
    const countsMap = getInteractionCountsMap(db, ids);

    const items = rows.map((row) =>
      formatOwnerArticle(
        row,
        tagsMap.get(row.article_id) || [],
        countsMap.get(row.article_id) || { like: 0, comment: 0, share: 0 },
        false
      )
    );

    return { items, total };
  },

  listPendingQueue(db, { page, limit }) {
    const countRow = db
      .prepare("SELECT COUNT(*) AS total FROM articles WHERE status = 'pending'")
      .get();
    const total = countRow ? countRow.total : 0;

    const offset = (page - 1) * limit;
    const rows = db
      .prepare(
        `SELECT a.*, c.name AS category_name, u.full_name AS author_name,
                jp.organisation_name, jp.affiliation_id
         FROM articles a
         JOIN categories c ON c.category_id = a.category_id
         JOIN users u ON u.user_id = a.author_id
         LEFT JOIN journalist_profiles jp ON jp.user_id = u.user_id
         WHERE a.status = 'pending'
         ORDER BY a.submitted_at ASC, a.article_id ASC
         LIMIT ? OFFSET ?`
      )
      .all(limit, offset);

    const ids = rows.map((r) => r.article_id);
    const tagsMap = getTagsMap(db, ids);

    const items = rows.map((row) => formatQueueItem(row, tagsMap.get(row.article_id) || []));
    return { items, total };
  },

  getReviewArticle(db, articleId, includeReviewMeta = false) {
    const row = this.findRawById(db, articleId);
    if (!row) {
      return null;
    }
    const tags = getTagsMap(db, [articleId]).get(articleId) || [];
    return formatReviewArticle(row, tags, includeReviewMeta);
  },

  listCategories(db) {
    return db.prepare('SELECT category_id, name FROM categories ORDER BY category_id ASC').all();
  },

  isPublished(db, articleId) {
    const row = db
      .prepare("SELECT article_id FROM articles WHERE article_id = ? AND status = 'published'")
      .get(articleId);
    return Boolean(row);
  },

  listPublished(db, { categoryId, q, sort, page, limit }) {
    const params = [];
    const conditions = ["a.status = 'published'"];

    if (categoryId !== null) {
      conditions.push('a.category_id = ?');
      params.push(categoryId);
    }

    if (q !== null) {
      const terms = q.split(/\s+/).filter(Boolean).slice(0, 5);
      for (const term of terms) {
        const escaped = term.replace(/[\\%_]/g, '\\$&');
        const pattern = `%${escaped}%`;
        conditions.push(
          `(LOWER(a.title) LIKE LOWER(?) ESCAPE '\\' OR LOWER(a.content) LIKE LOWER(?) ESCAPE '\\' OR EXISTS (SELECT 1 FROM article_tags t WHERE t.article_id = a.article_id AND LOWER(t.tag) = LOWER(?)))`
        );
        params.push(pattern, pattern, term);
      }
    }

    const where = conditions.join(' AND ');
    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM articles a WHERE ${where}`)
      .get(...params);
    const total = countRow ? countRow.total : 0;

    const orderBy =
      sort === 'trending'
        ? 'like_count DESC, a.published_at DESC, a.article_id DESC'
        : 'a.published_at DESC, a.article_id DESC';

    const offset = (page - 1) * limit;
    const rows = db
      .prepare(
        `SELECT a.*, c.name AS category_name, u.full_name AS author_name,
                COALESCE(lk.cnt, 0) AS like_count
         FROM articles a
         JOIN categories c ON c.category_id = a.category_id
         JOIN users u ON u.user_id = a.author_id
         LEFT JOIN (
           SELECT article_id, COUNT(*) AS cnt
           FROM interactions
           WHERE type = 'like'
           GROUP BY article_id
         ) lk ON lk.article_id = a.article_id
         WHERE ${where}
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    const ids = rows.map((r) => r.article_id);
    const tagsMap = getTagsMap(db, ids);
    const countsMap = getInteractionCountsMap(db, ids);

    const items = rows.map((row) => {
      const counts = countsMap.get(row.article_id) || { like: 0, comment: 0, share: 0 };
      return {
        article_id: row.article_id,
        title: row.title,
        excerpt: formatExcerpt(row.content),
        category: {
          category_id: row.category_id,
          name: row.category_name,
        },
        author: {
          user_id: row.author_id,
          full_name: row.author_name,
        },
        tags: tagsMap.get(row.article_id) || [],
        media_link: row.media_link ?? null,
        published_at: row.published_at,
        like_count: counts.like,
        comment_count: counts.comment,
        share_count: counts.share,
      };
    });

    return { items, total };
  },

  getPublishedDetail(db, articleId, readerUserId = null) {
    const row = db
      .prepare(
        `SELECT a.*, c.name AS category_name, u.full_name AS author_name
         FROM articles a
         JOIN categories c ON c.category_id = a.category_id
         JOIN users u ON u.user_id = a.author_id
         WHERE a.article_id = ? AND a.status = 'published'`
      )
      .get(articleId);

    if (!row) {
      return null;
    }

    const tags = getTagsMap(db, [articleId]).get(articleId) || [];
    const counts = getInteractionCountsMap(db, [articleId]).get(articleId) || {
      like: 0,
      comment: 0,
      share: 0,
    };

    let likedByMe = false;
    if (readerUserId !== null) {
      const likeRow = db
        .prepare(
          `SELECT interaction_id
           FROM interactions
           WHERE article_id = ? AND user_id = ? AND type = 'like'`
        )
        .get(articleId, readerUserId);
      likedByMe = Boolean(likeRow);
    }

    return {
      article_id: row.article_id,
      title: row.title,
      excerpt: formatExcerpt(row.content),
      content: row.content,
      category: {
        category_id: row.category_id,
        name: row.category_name,
      },
      author: {
        user_id: row.author_id,
        full_name: row.author_name,
      },
      tags,
      media_link: row.media_link ?? null,
      published_at: row.published_at,
      like_count: counts.like,
      comment_count: counts.comment,
      share_count: counts.share,
      liked_by_me: likedByMe,
    };
  },
};
