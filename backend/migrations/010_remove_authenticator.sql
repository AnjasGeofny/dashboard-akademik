DELETE FROM app.sessions WHERE stage = 'mfa';

ALTER TABLE app.sessions
  DROP COLUMN pending_secret,
  DROP COLUMN attempts,
  ADD CONSTRAINT sessions_stage_check CHECK (stage IN ('anonymous', 'password', 'full'));

DROP TABLE app.recovery_codes;
ALTER TABLE app.users DROP COLUMN mfa_secret, DROP COLUMN mfa_enabled, DROP COLUMN mfa_last_step;
