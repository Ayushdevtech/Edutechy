// ── SUPABASE CONFIG ──
// Replace with YOUR Supabase project URL and anon key
const SUPABASE_URL      = 'https://ajsepyqjxxaunaitbeth.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFqc2VweXFqeHhhdW5haXRiZXRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2MTg0NzcsImV4cCI6MjA5NzE5NDQ3N30.1pVhuATEEyBdbx9muxXhfr1ATWHgjbvJf1lvrt99KW4';

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/*
=======================================================
  PASTE THIS SQL IN SUPABASE SQL EDITOR AND RUN IT
=======================================================

-- PROFILES
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  bio TEXT DEFAULT '',
  age INT,
  xp INT DEFAULT 0,
  games_played INT DEFAULT 0,
  time_spent INT DEFAULT 0,
  pdfs_read INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- FOLLOWERS
CREATE TABLE followers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

-- POSTS
CREATE TABLE posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image_url TEXT,
  likes INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- LIKES
CREATE TABLE likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  UNIQUE(user_id, post_id)
);

-- COMMENTS
CREATE TABLE comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CHAT
CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- GAMES (admin managed)
CREATE TABLE games (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'G',
  game_url TEXT NOT NULL,
  xp_reward INT DEFAULT 50,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PDFs (admin managed)
CREATE TABLE pdfs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  pdf_url TEXT NOT NULL,
  thumbnail_url TEXT,
  topic TEXT,
  xp_reward INT DEFAULT 30,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ACTIVITY LOG
CREATE TABLE activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  activity_name TEXT NOT NULL,
  xp_gained INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- APP CONFIG (admin stores API keys here)
CREATE TABLE app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdfs ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- POLICIES
CREATE POLICY "public_profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT WITH CHECK (auth.uid()=id);
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE USING (auth.uid()=id);

CREATE POLICY "public_posts" ON posts FOR SELECT USING (true);
CREATE POLICY "insert_post" ON posts FOR INSERT WITH CHECK (auth.uid()=user_id);
CREATE POLICY "delete_own_post" ON posts FOR DELETE USING (auth.uid()=user_id);
CREATE POLICY "update_post_likes" ON posts FOR UPDATE USING (true);

CREATE POLICY "public_likes" ON likes FOR SELECT USING (true);
CREATE POLICY "manage_likes" ON likes FOR ALL USING (auth.uid()=user_id);

CREATE POLICY "public_comments" ON comments FOR SELECT USING (true);
CREATE POLICY "insert_comment" ON comments FOR INSERT WITH CHECK (auth.uid()=user_id);

CREATE POLICY "public_chat" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "send_message" ON chat_messages FOR INSERT WITH CHECK (auth.uid()=user_id);
CREATE POLICY "delete_own_msg" ON chat_messages FOR DELETE USING (auth.uid()=user_id);

CREATE POLICY "public_games" ON games FOR SELECT USING (is_active=true);
CREATE POLICY "public_pdfs" ON pdfs FOR SELECT USING (is_active=true);
CREATE POLICY "admin_games" ON games FOR ALL USING (auth.role()='authenticated');
CREATE POLICY "admin_pdfs" ON pdfs FOR ALL USING (auth.role()='authenticated');

CREATE POLICY "own_activity" ON activity_log FOR SELECT USING (auth.uid()=user_id);
CREATE POLICY "insert_activity" ON activity_log FOR INSERT WITH CHECK (auth.uid()=user_id);

CREATE POLICY "public_followers" ON followers FOR SELECT USING (true);
CREATE POLICY "manage_follows" ON followers FOR ALL USING (auth.uid()=follower_id);

-- app_config: all logged-in users can READ (to get gemini key), only admin writes via admin panel
CREATE POLICY "read_config" ON app_config FOR SELECT USING (true);
CREATE POLICY "admin_config" ON app_config FOR ALL USING (auth.role()='authenticated');

-- Storage bucket for post images
INSERT INTO storage.buckets (id, name, public) VALUES ('posts', 'posts', true);
CREATE POLICY "public_post_imgs" ON storage.objects FOR SELECT USING (bucket_id='posts');
CREATE POLICY "upload_post_imgs" ON storage.objects FOR INSERT WITH CHECK (bucket_id='posts' AND auth.role()='authenticated');

-- Enable Realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
*/
