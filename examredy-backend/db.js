const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Auto-create tables on startup
const initializeDatabase = async () => {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Initializing database...');

    // Create tables in order (respecting foreign key dependencies)
    
    // 1. States
    await client.query(`
      CREATE TABLE IF NOT EXISTS states (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Languages
    await client.query(`
      CREATE TABLE IF NOT EXISTS languages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(10) NOT NULL UNIQUE,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. Categories
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        image_url TEXT,
        is_active BOOLEAN DEFAULT true,
        display_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. Boards
    await client.query(`
      CREATE TABLE IF NOT EXISTS boards (
        id SERIAL PRIMARY KEY,
        state_id INT REFERENCES states(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(state_id, name)
      )
    `);

    // 5. Classes
    await client.query(`
      CREATE TABLE IF NOT EXISTS classes (
        id SERIAL PRIMARY KEY,
        board_id INT REFERENCES boards(id) ON DELETE CASCADE,
        name VARCHAR(50) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(board_id, name)
      )
    `);

    // 6. Streams
    await client.query(`
      CREATE TABLE IF NOT EXISTS streams (
        id SERIAL PRIMARY KEY,
        class_id INT REFERENCES classes(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(class_id, name)
      )
    `);

    // 7. Subjects
    await client.query(`
      CREATE TABLE IF NOT EXISTS subjects (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        category_id INT REFERENCES categories(id),
        board_id INT REFERENCES boards(id),
        class_id INT REFERENCES classes(id),
        stream_id INT REFERENCES streams(id),
        language_id INT REFERENCES languages(id),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 8. Chapters
    await client.query(`
      CREATE TABLE IF NOT EXISTS chapters (
        id SERIAL PRIMARY KEY,
        subject_id INT REFERENCES subjects(id) ON DELETE CASCADE,
        name VARCHAR(200) NOT NULL,
        chapter_number INT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 9. Users
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        is_admin BOOLEAN DEFAULT false,
        referral_code VARCHAR(20) UNIQUE,
        referred_by INT REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 10. User Daily Usage
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_daily_usage (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        usage_date DATE NOT NULL,
        practice_count INT DEFAULT 0,
        last_reset TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, usage_date)
      )
    `);

    // 11. Subscription Plans
    await client.query(`
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        duration_hours NUMERIC NOT NULL,
        price NUMERIC(10, 2) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 12. User Subscriptions
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        plan_id INT REFERENCES subscription_plans(id),
        activated_at TIMESTAMP NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        is_active BOOLEAN DEFAULT true,
        source VARCHAR(50) DEFAULT 'payment',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 13. Payments
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        plan_id INT REFERENCES subscription_plans(id),
        amount NUMERIC(10, 2) NOT NULL,
        razorpay_order_id VARCHAR(100),
        razorpay_payment_id VARCHAR(100),
        razorpay_signature VARCHAR(255),
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 14. Referrals
    await client.query(`
      CREATE TABLE IF NOT EXISTS referrals (
        id SERIAL PRIMARY KEY,
        referrer_id INT REFERENCES users(id) ON DELETE CASCADE,
        referred_user_id INT REFERENCES users(id) ON DELETE CASCADE,
        bonus_activated BOOLEAN DEFAULT false,
        bonus_expires_at TIMESTAMP,
        first_practice_date DATE,
        second_practice_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 15. MCQ Pool
    await client.query(`
      CREATE TABLE IF NOT EXISTS mcq_pool (
        id SERIAL PRIMARY KEY,
        subject_id INT REFERENCES subjects(id),
        chapter_id INT REFERENCES chapters(id),
        question_text TEXT NOT NULL,
        option_a TEXT NOT NULL,
        option_b TEXT NOT NULL,
        option_c TEXT NOT NULL,
        option_d TEXT NOT NULL,
        correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
        explanation TEXT,
        difficulty VARCHAR(20) DEFAULT 'medium',
        language_id INT REFERENCES languages(id),
        question_hash VARCHAR(64) UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 16. MCQ User History
    await client.query(`
      CREATE TABLE IF NOT EXISTS mcq_user_history (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        mcq_id INT REFERENCES mcq_pool(id) ON DELETE CASCADE,
        selected_option CHAR(1) CHECK (selected_option IN ('A', 'B', 'C', 'D')),
        is_correct BOOLEAN,
        session_id VARCHAR(100),
        answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 17. Group Sessions
    await client.query(`
      CREATE TABLE IF NOT EXISTS group_sessions (
        id SERIAL PRIMARY KEY,
        created_by INT REFERENCES users(id) ON DELETE CASCADE,
        subject_id INT REFERENCES subjects(id),
        chapter_id INT REFERENCES chapters(id),
        status VARCHAR(50) DEFAULT 'waiting',
        max_participants INT DEFAULT 10,
        started_at TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 18. Group Participants
    await client.query(`
      CREATE TABLE IF NOT EXISTS group_participants (
        id SERIAL PRIMARY KEY,
        session_id INT REFERENCES group_sessions(id) ON DELETE CASCADE,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        score INT DEFAULT 0,
        accuracy NUMERIC(5, 2) DEFAULT 0,
        rank INT,
        UNIQUE(session_id, user_id)
      )
    `);

    // 19. Group Results
    await client.query(`
      CREATE TABLE IF NOT EXISTS group_results (
        id SERIAL PRIMARY KEY,
        session_id INT REFERENCES group_sessions(id) ON DELETE CASCADE,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        mcq_id INT REFERENCES mcq_pool(id) ON DELETE CASCADE,
        selected_option CHAR(1) CHECK (selected_option IN ('A', 'B', 'C', 'D')),
        is_correct BOOLEAN,
        answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 20. AI Providers
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_providers (
        id SERIAL PRIMARY KEY,
        provider_name VARCHAR(50) NOT NULL UNIQUE,
        api_key TEXT,
        is_active BOOLEAN DEFAULT false,
        priority INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 21. Ads Settings
    await client.query(`
      CREATE TABLE IF NOT EXISTS ads_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(100) NOT NULL UNIQUE,
        setting_value TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 22. System Settings
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(100) NOT NULL UNIQUE,
        setting_value TEXT NOT NULL,
        description TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ All tables created successfully');

    // Insert default system settings
    await client.query(`
      INSERT INTO system_settings (setting_key, setting_value, description)
      VALUES 
        ('FREE_DAILY_LIMIT', '2', 'Number of free practice sessions allowed per day'),
        ('FREE_LIMIT_WINDOW_HOURS', '24', 'Time window in hours for free limit reset'),
        ('GROUP_SIZE_LIMIT', '10', 'Maximum number of participants in group practice'),
        ('MCQ_PER_SESSION', '10', 'Number of MCQs per practice session')
      ON CONFLICT (setting_key) DO NOTHING
    `);

    console.log('✅ Default system settings inserted');

    // Insert default subscription plans
    await client.query(`
      INSERT INTO subscription_plans (name, duration_hours, price, is_active)
      VALUES 
        ('1 Hour Plan', 1, 29.00, true),
        ('3 Hour Plan', 3, 79.00, true)
      ON CONFLICT DO NOTHING
    `);

    console.log('✅ Default subscription plans inserted');

    // Insert default categories
    await client.query(`
      INSERT INTO categories (name, slug, description, is_active, display_order)
      VALUES 
        ('School', 'school', 'School education MCQs', true, 1),
        ('University', 'university', 'University level MCQs', true, 2),
        ('UPSC', 'upsc', 'UPSC exam preparation', true, 3),
        ('CTET', 'ctet', 'Central Teacher Eligibility Test', true, 4),
        ('SSC', 'ssc', 'Staff Selection Commission', true, 5),
        ('Banking', 'banking', 'Banking exams', true, 6),
        ('Railway', 'railway', 'Railway exams', true, 7),
        ('State Govt', 'state-govt', 'State government exams', true, 8),
        ('Others', 'others', 'Other competitive exams', true, 9)
      ON CONFLICT (slug) DO NOTHING
    `);

    console.log('✅ Default categories inserted');

    // Insert default languages
    await client.query(`
      INSERT INTO languages (name, code, is_active)
      VALUES 
        ('English', 'en', true),
        ('Hindi', 'hi', true),
        ('Tamil', 'ta', true),
        ('Telugu', 'te', true),
        ('Bengali', 'bn', true),
        ('Marathi', 'mr', true),
        ('Gujarati', 'gu', true),
        ('Kannada', 'kn', true),
        ('Malayalam', 'ml', true),
        ('Punjabi', 'pa', true)
      ON CONFLICT (code) DO NOTHING
    `);

    console.log('✅ Default languages inserted');

    // Create admin user if not exists
    const bcrypt = require('bcryptjs');
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@examredy.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await client.query(`
      INSERT INTO users (email, password_hash, name, is_admin, referral_code)
      VALUES ($1, $2, 'Admin', true, 'ADMIN2024')
      ON CONFLICT (email) DO NOTHING
    `, [adminEmail, hashedPassword]);

    console.log('✅ Admin user created');

    // Insert default AI providers
    await client.query(`
      INSERT INTO ai_providers (provider_name, api_key, is_active, priority)
      VALUES 
        ('openai', $1, true, 1),
        ('gemini', $2, false, 2)
      ON CONFLICT (provider_name) DO NOTHING
    `, [process.env.OPENAI_API_KEY || '', process.env.GEMINI_API_KEY || '']);

    console.log('✅ AI providers configured');

    // Insert default ads settings
    await client.query(`
      INSERT INTO ads_settings (setting_key, setting_value)
      VALUES 
        ('ads_enabled', 'false'),
        ('header_ad_script', ''),
        ('body_ad_script', ''),
        ('ads_txt_content', '')
      ON CONFLICT (setting_key) DO NOTHING
    `);

    console.log('✅ Ads settings initialized');

    console.log('🎉 Database initialization complete!');

  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Test connection
pool.on('connect', () => {
  console.log('✅ Database connected successfully');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
  process.exit(-1);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  initializeDatabase
};
