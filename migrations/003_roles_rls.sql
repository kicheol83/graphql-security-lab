CREATE ROLE lab_app LOGIN PASSWORD 'lab_app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO lab_app;
GRANT SELECT ON users, pastes TO lab_app;
ALTER TABLE pastes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pastes FORCE ROW LEVEL SECURITY;
-- 요청별 사용자 컨텍스트가 없으면 공개 행만 허용합니다.
CREATE POLICY paste_read ON pastes FOR SELECT TO lab_app USING (
    is_public
    OR owner_id::text = current_setting('app.user_id', true)
    OR current_setting('app.user_role', true) = 'ADMIN'
);
