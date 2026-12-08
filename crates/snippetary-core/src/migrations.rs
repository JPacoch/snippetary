use rusqlite::Connection;

pub const CURRENT_SCHEMA_VERSION: i32 = 2;

pub fn run_migrations(conn: &Connection) -> Result<(), rusqlite::Error> {
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        PRAGMA synchronous = NORMAL;

        CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            applied_at TEXT NOT NULL
        );
        ",
    )?;

    let current_version: i32 = conn
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |row| row.get(0),
        )
        .unwrap_or(0);

    if current_version < 1 {
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS folders (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
                icon TEXT NOT NULL DEFAULT 'folder',
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS snippets (
                id TEXT PRIMARY KEY,
                folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
                title TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                is_favorite INTEGER NOT NULL DEFAULT 0,
                is_deleted INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS fragments (
                id TEXT PRIMARY KEY,
                snippet_id TEXT NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
                label TEXT NOT NULL,
                language TEXT NOT NULL DEFAULT 'plaintext',
                code TEXT NOT NULL DEFAULT '',
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS tags (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL UNIQUE COLLATE NOCASE,
                color TEXT NOT NULL DEFAULT '#5E6AD2'
            );

            CREATE TABLE IF NOT EXISTS snippet_tags (
                snippet_id TEXT NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
                tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                PRIMARY KEY (snippet_id, tag_id)
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS snippets_fts USING fts5(
                snippet_id UNINDEXED,
                title,
                notes,
                tags,
                code,
                tokenize='unicode61 tokenchars ''_-.#'''
            );

            CREATE INDEX IF NOT EXISTS idx_snippets_folder_id ON snippets(folder_id);
            CREATE INDEX IF NOT EXISTS idx_snippets_is_deleted ON snippets(is_deleted);
            CREATE INDEX IF NOT EXISTS idx_snippets_is_favorite ON snippets(is_favorite);
            CREATE INDEX IF NOT EXISTS idx_snippets_updated_at ON snippets(updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_fragments_snippet_id ON fragments(snippet_id, sort_order);
            CREATE INDEX IF NOT EXISTS idx_folders_parent_id ON folders(parent_id, sort_order);
            ",
        )?;

        conn.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?1, ?2)",
            rusqlite::params![1, chrono::Utc::now().to_rfc3339()],
        )?;
    }

    if current_version < 2 {
        let has_item_type: bool = conn
            .prepare("PRAGMA table_info(snippets)")?
            .query_map([], |row| row.get::<_, String>(1))?
            .filter_map(Result::ok)
            .any(|col| col == "item_type");

        if !has_item_type {
            conn.execute_batch(
                "ALTER TABLE snippets ADD COLUMN item_type TEXT NOT NULL DEFAULT 'snippet';",
            )?;
        }

        conn.execute_batch(
            "CREATE INDEX IF NOT EXISTS idx_snippets_item_type ON snippets(item_type);",
        )?;

        conn.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?1, ?2)",
            rusqlite::params![2, chrono::Utc::now().to_rfc3339()],
        )?;
    }

    Ok(())
}
