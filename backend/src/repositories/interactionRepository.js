function countByType(db, articleId, type) {
  const row = db
    .prepare('SELECT COUNT(*) AS cnt FROM interactions WHERE article_id = ? AND type = ?')
    .get(articleId, type);
  return row ? row.cnt : 0;
}

export const interactionRepository = {
  toggleLike(db, { articleId, userId, now }) {
    const tx = db.transaction(() => {
      const existing = db
        .prepare(
          `SELECT interaction_id
           FROM interactions
           WHERE article_id = ? AND user_id = ? AND type = 'like'`
        )
        .get(articleId, userId);

      let liked;
      if (existing) {
        db.prepare('DELETE FROM interactions WHERE interaction_id = ?').run(existing.interaction_id);
        liked = false;
      } else {
        db.prepare(
          `INSERT INTO interactions (article_id, user_id, type, comment_text, created_at)
           VALUES (?, ?, 'like', NULL, ?)`
        ).run(articleId, userId, now);
        liked = true;
      }

      const likeCount = countByType(db, articleId, 'like');
      return { liked, likeCount };
    });

    return tx();
  },

  listComments(db, { articleId, page, limit }) {
    const total = countByType(db, articleId, 'comment');
    const offset = (page - 1) * limit;

    const rows = db
      .prepare(
        `SELECT i.interaction_id, i.user_id, u.full_name, u.role, i.comment_text, i.created_at
         FROM interactions i
         JOIN users u ON u.user_id = i.user_id
         WHERE i.article_id = ? AND i.type = 'comment'
         ORDER BY i.created_at DESC, i.interaction_id DESC
         LIMIT ? OFFSET ?`
      )
      .all(articleId, limit, offset);

    const items = rows.map((row) => ({
      interaction_id: row.interaction_id,
      user: {
        user_id: row.user_id,
        full_name: row.full_name,
        role: row.role,
      },
      comment_text: row.comment_text,
      created_at: row.created_at,
    }));

    return { items, total };
  },

  createComment(db, { articleId, userId, commentText, now }) {
    const tx = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO interactions (article_id, user_id, type, comment_text, created_at)
           VALUES (?, ?, 'comment', ?, ?)`
        )
        .run(articleId, userId, commentText, now);

      const interactionId = Number(info.lastInsertRowid);
      const row = db
        .prepare(
          `SELECT i.interaction_id, i.user_id, u.full_name, u.role, i.comment_text, i.created_at
           FROM interactions i
           JOIN users u ON u.user_id = i.user_id
           WHERE i.interaction_id = ?`
        )
        .get(interactionId);

      const commentCount = countByType(db, articleId, 'comment');
      return {
        comment: {
          interaction_id: row.interaction_id,
          user: {
            user_id: row.user_id,
            full_name: row.full_name,
            role: row.role,
          },
          comment_text: row.comment_text,
          created_at: row.created_at,
        },
        commentCount,
      };
    });

    return tx();
  },

  createShare(db, { articleId, userId, now }) {
    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO interactions (article_id, user_id, type, comment_text, created_at)
         VALUES (?, ?, 'share', NULL, ?)`
      ).run(articleId, userId, now);

      return countByType(db, articleId, 'share');
    });

    return tx();
  },
};
