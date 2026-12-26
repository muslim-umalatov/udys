-- Kullanıcılar tablosu
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  school_number VARCHAR(20),
  faculty       VARCHAR(100),
  department    VARCHAR(100),
  grade         SMALLINT,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  birth_date    DATE,
  phone         VARCHAR(20),
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(10)  NOT NULL CHECK (role IN ('teacher', 'student')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Dersler tablosu
CREATE TABLE IF NOT EXISTS classes (
  id             SERIAL PRIMARY KEY,
  teacher_id     INTEGER      NOT NULL REFERENCES users(id),
  subject_name   VARCHAR(255) NOT NULL,
  course_code    VARCHAR(50)  NOT NULL,
  faculty        VARCHAR(100) NOT NULL,
  department     VARCHAR(100) NOT NULL,
  grade          SMALLINT     NOT NULL,
  join_code      VARCHAR(8)   NOT NULL UNIQUE,
  banner_image   TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Haftalık ders programı
CREATE TABLE IF NOT EXISTS class_schedule (
  id       SERIAL PRIMARY KEY,
  class_id INTEGER     NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day      VARCHAR(20) NOT NULL,
  time     TIME        NOT NULL,
  room     VARCHAR(100)
);

-- Sınavlar
CREATE TABLE IF NOT EXISTS class_exams (
  id        SERIAL PRIMARY KEY,
  class_id  INTEGER     NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  exam_type VARCHAR(50) NOT NULL,
  date      DATE        NOT NULL,
  time      TIME,
  room      VARCHAR(100)
);

-- Değerlendirme kriterleri (toplam yüzde 100'ü geçmemeli)
CREATE TABLE IF NOT EXISTS class_evaluations (
  id         SERIAL PRIMARY KEY,
  class_id   INTEGER      NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  eval_type  VARCHAR(100) NOT NULL,
  percentage SMALLINT     NOT NULL CHECK (percentage > 0 AND percentage <= 100)
);

-- Öğrenci-ders kaydı
CREATE TABLE IF NOT EXISTS enrollments (
  id         SERIAL PRIMARY KEY,
  class_id   INTEGER     NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES users(id),
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (class_id, student_id)
);

-- Duyurular
CREATE TABLE IF NOT EXISTS announcements (
  id         SERIAL PRIMARY KEY,
  class_id   INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  author_id  INTEGER NOT NULL REFERENCES users(id),
  title      TEXT    NOT NULL,
  body_html  TEXT    NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Duyuru ekleri (dosyalar diskte, veritabanında yalnızca yol saklanır)
CREATE TABLE IF NOT EXISTS announcement_files (
  id               SERIAL PRIMARY KEY,
  announcement_id  INTEGER      NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  original_name    VARCHAR(255) NOT NULL,
  stored_path      TEXT         NOT NULL,
  size             BIGINT       NOT NULL,
  uploaded_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);