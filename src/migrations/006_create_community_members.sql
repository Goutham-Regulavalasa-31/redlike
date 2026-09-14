CREATE TABLE community_members (
  user_id INTEGER NOT NULL REFERENCES users(id),
  community_id INTEGER NOT NULL REFERENCES communities(id),
  role VARCHAR(20) NOT NULL DEFAULT 'member', -- member | moderator
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  PRIMARY KEY (user_id, community_id)
);

CREATE INDEX idx_community_members_user_id ON community_members(user_id);
CREATE INDEX idx_community_members_community_id ON community_members(community_id);