CREATE TABLE users (
    id uuid PRIMARY KEY,
    username text NOT NULL UNIQUE,
    role text NOT NULL CHECK (role IN ('USER', 'ADMIN')),
    password_hash text NOT NULL
);
CREATE TABLE pastes (
    id uuid PRIMARY KEY,
    owner_id uuid NOT NULL REFERENCES users(id),
    title text NOT NULL,
    content text NOT NULL,
    is_public boolean NOT NULL DEFAULT false,
    ip_address inet NOT NULL,
    user_agent text NOT NULL
);
CREATE INDEX pastes_owner_idx ON pastes(owner_id);
