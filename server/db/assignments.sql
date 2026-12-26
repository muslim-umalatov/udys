-- Ödevler (öğretmen tarafından oluşturulur)
CREATE TABLE IF NOT EXISTS assignments (
  id          SERIAL PRIMARY KEY,
  class_id    INTEGER     NOT NULL REFERENCES classes(id)  ON DELETE CASCADE,
  author_id   INTEGER     NOT NULL REFERENCES users(id),
  title       TEXT        NOT NULL,
  body_html   TEXT        NOT NULL DEFAULT '',
  due_date    TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ödev ekleri (öğretmen tarafından yüklenir)
CREATE TABLE IF NOT EXISTS assignment_files (
  id               SERIAL PRIMARY KEY,
  assignment_id    INTEGER      NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  original_name    VARCHAR(255) NOT NULL,
  stored_path      TEXT         NOT NULL,
  size             BIGINT       NOT NULL,
  uploaded_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Öğrenci teslimatlari (bir öğrenci bir ödev için yalnızca bir kez teslim edebilir)
CREATE TABLE IF NOT EXISTS submissions (
  id             SERIAL PRIMARY KEY,
  assignment_id  INTEGER     NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id     INTEGER     NOT NULL REFERENCES users(id),
  submitted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, student_id)
);

-- Teslimat dosyaları (öğrenci tarafından yüklenir)
CREATE TABLE IF NOT EXISTS submission_files (
  id             SERIAL PRIMARY KEY,
  submission_id  INTEGER      NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  original_name  VARCHAR(255) NOT NULL,
  stored_path    TEXT         NOT NULL,
  size           BIGINT       NOT NULL,
  uploaded_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
