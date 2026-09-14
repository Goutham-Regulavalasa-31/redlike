const bcrypt = require('bcrypt');
const pool = require('../config/db');

async function seed() {
  // Wipe existing data (CASCADE handles FK dependencies) so this script
  // can be re-run safely without duplicate-key errors.
  await pool.query(`
    TRUNCATE TABLE
      votes,
      community_members,
      comments,
      posts,
      communities,
      users
    RESTART IDENTITY CASCADE;
  `);

  // --- Users ---
  const passwordHash = await bcrypt.hash('password123', 10);

  const usersResult = await pool.query(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES
       ('alice', 'alice@example.com', $1, 'admin'),
       ('bob', 'bob@example.com', $1, 'user'),
       ('carol', 'carol@example.com', $1, 'user')
     RETURNING id, username`,
    [passwordHash]
  );
  const [alice, bob, carol] = usersResult.rows;

  // --- Communities ---
  const communitiesResult = await pool.query(
    `INSERT INTO communities (name, description, created_by)
     VALUES
       ('programming', 'Discuss code, languages, and tools', $1),
       ('gaming', 'Video games of all kinds', $2)
     RETURNING id, name`,
    [alice.id, bob.id]
  );
  const [programming, gaming] = communitiesResult.rows;

  // --- Community members ---
  await pool.query(
    `INSERT INTO community_members (user_id, community_id, role)
     VALUES
       ($1, $3, 'moderator'),
       ($2, $3, 'member'),
       ($2, $4, 'moderator'),
       ($1, $4, 'member')`,
    [alice.id, bob.id, programming.id, gaming.id]
  );

  // --- Posts ---
  const postsResult = await pool.query(
    `INSERT INTO posts (title, body, user_id, community_id)
     VALUES
       ('Why Express 5 changed async error handling', 'No more manual try/catch needed...', $1, $3),
       ('Best roguelikes of 2026', 'Looking for recommendations', $2, $4)
     RETURNING id, title`,
    [alice.id, bob.id, programming.id, gaming.id]
  );
  const [expressPost, roguelikePost] = postsResult.rows;

  // --- Comments (including a nested reply) ---
  const topLevelComment = await pool.query(
    `INSERT INTO comments (body, user_id, post_id, parent_comment_id)
     VALUES ('Great writeup, saved me a headache', $1, $2, NULL)
     RETURNING id`,
    [bob.id, expressPost.id]
  );

  await pool.query(
    `INSERT INTO comments (body, user_id, post_id, parent_comment_id)
     VALUES ('Agreed — the async promise rejection catching is huge', $1, $2, $3)`,
    [carol.id, expressPost.id, topLevelComment.rows[0].id]
  );

  await pool.query(
    `INSERT INTO comments (body, user_id, post_id, parent_comment_id)
     VALUES ('Try Tales of Maj Eyal, it is criminally underrated', $1, $2, NULL)`,
    [alice.id, roguelikePost.id]
  );

  // --- Votes ---
  await pool.query(
    `INSERT INTO votes (user_id, post_id, value)
     VALUES
       ($1, $3, 1),
       ($2, $3, 1),
       ($2, $4, -1)`,
    [bob.id, carol.id, expressPost.id, roguelikePost.id]
  );

  console.log('seed complete.');
  await pool.end();
}

seed().catch((err) => {
  console.error('seed failed:', err);
  process.exit(1);
});