-- Times are milliseconds since 1970. JSON columns hold the shapes in
-- lib/services/types.ts and lib/types.

CREATE TABLE users (
  id TEXT PRIMARY KEY, -- Firebase uid
  email TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  has_password INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL CHECK (provider IN ('password', 'google')),
  name TEXT NOT NULL,
  avatar_url TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX users_email ON users (email);

CREATE TABLE forms (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  pages TEXT NOT NULL,
  comments TEXT NOT NULL DEFAULT '{}',
  page_count INTEGER NOT NULL,
  field_count INTEGER NOT NULL,
  -- The latest row in form_versions. Kept when a form is unpublished.
  published_version INTEGER,
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX forms_owner ON forms (owner_id, updated_at DESC);

-- What respondents saw each time the form was published. Responses point at
-- the version they answered, so later edits never change their meaning.
CREATE TABLE form_versions (
  form_id TEXT NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  pages TEXT NOT NULL,
  published_at INTEGER NOT NULL,
  PRIMARY KEY (form_id, version)
);

CREATE TABLE form_settings (
  form_id TEXT PRIMARY KEY REFERENCES forms (id) ON DELETE CASCADE,
  -- Who can open the published form. 'password' is reserved for locked forms.
  access TEXT NOT NULL DEFAULT 'link'
    CHECK (access IN ('owner', 'link', 'list', 'password')),
  accepting_responses INTEGER NOT NULL DEFAULT 1,
  retention_days INTEGER NOT NULL DEFAULT 90,
  -- Every other setting, as JSON.
  options TEXT NOT NULL DEFAULT '{}'
);

-- Holds what was said, never who said it: locked forms will keep confirmed
-- emails in their own table so a form can stay anonymous.
CREATE TABLE responses (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  submitted_at INTEGER NOT NULL,
  duration_sec INTEGER,
  answers TEXT NOT NULL,
  submit_key TEXT,
  UNIQUE (form_id, submit_key)
);
CREATE INDEX responses_form ON responses (form_id, submitted_at DESC, id DESC);

-- Files sent as answers. The bytes are in R2 at answers/<id>. When a form or
-- response goes, the row stays with response_id NULL until the bytes are
-- deleted too.
CREATE TABLE response_files (
  id TEXT PRIMARY KEY,
  form_id TEXT REFERENCES forms (id) ON DELETE SET NULL,
  field_id TEXT NOT NULL,
  response_id TEXT REFERENCES responses (id) ON DELETE SET NULL,
  attached INTEGER NOT NULL DEFAULT 0, -- 1 once a response has used it
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  type TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX response_files_response ON response_files (response_id);
CREATE INDEX response_files_form ON response_files (form_id);

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('editor', 'viewer', 'contact')),
  status TEXT NOT NULL CHECK (status IN ('active', 'invited')),
  added_at INTEGER NOT NULL,
  UNIQUE (owner_id, email)
);

-- Uploaded assets are in R2 at assets/<id>. Linked ones only have a url.
CREATE TABLE assets (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  url TEXT NOT NULL,
  uploaded INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX assets_owner ON assets (owner_id, created_at DESC);

-- The settings screen edits one webhook per form today. The table allows more.
CREATE TABLE webhooks (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  secret TEXT NOT NULL,
  headers TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX webhooks_form ON webhooks (form_id, created_at);

-- One row per response and webhook. next_attempt_at is NULL once it is delivered
-- or given up on.
CREATE TABLE webhook_deliveries (
  id TEXT PRIMARY KEY,
  webhook_id TEXT NOT NULL REFERENCES webhooks (id) ON DELETE CASCADE,
  response_id TEXT NOT NULL REFERENCES responses (id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER,
  last_result TEXT,
  created_at INTEGER NOT NULL,
  delivered_at INTEGER
);
CREATE INDEX webhook_deliveries_due ON webhook_deliveries (next_attempt_at)
  WHERE next_attempt_at IS NOT NULL;
CREATE INDEX webhook_deliveries_webhook ON webhook_deliveries (webhook_id, created_at);
CREATE INDEX webhook_deliveries_response ON webhook_deliveries (response_id);
