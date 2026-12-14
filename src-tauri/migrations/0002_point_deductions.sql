CREATE TABLE point_deductions (
    id TEXT PRIMARY KEY NOT NULL,
    season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount >= 0),
    explanation TEXT NOT NULL CHECK (length(trim(explanation)) > 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (team_id, season_id) REFERENCES teams(id, season_id) ON DELETE CASCADE
);

CREATE INDEX point_deductions_season_idx ON point_deductions (season_id, created_at);
