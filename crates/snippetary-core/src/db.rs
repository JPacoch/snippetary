use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::Mutex;

use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use thiserror::Error;
use uuid::Uuid;

use crate::migrations::run_migrations;
use crate::models::{
    CreateSnippetInput, ExportArchive, Folder, FolderMutation, Fragment, FragmentInput,
    ImportSummary, LibraryCounts, SearchQuery, Snippet, Tag, TagMutation, UpdateSnippetInput,
};

#[derive(Debug, Error)]
pub enum DbError {
    #[error("SQLite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("Serialization error: {0}")]
    Serde(#[from] serde_json::Error),
    #[error("Not found: {0}")]
    NotFound(String),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
    #[error("Database lock poisoned")]
    LockPoisoned,
}

const TAG_PALETTE: &[&str] = &[
    "#5E6AD2", // Linear Indigo
    "#26B5CE", // Cyan
    "#4CB782", // Emerald
    "#F2C94C", // Amber
    "#EB5757", // Coral Red
    "#9B51E0", // Violet
    "#F2994A", // Tangerine
    "#56CCF2", // Sky
];

pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    pub fn open<P: AsRef<Path>>(path: P) -> Result<Self, DbError> {
        if let Some(parent) = path.as_ref().parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let conn = Connection::open(path)?;
        run_migrations(&conn)?;
        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    pub fn open_in_memory() -> Result<Self, DbError> {
        let conn = Connection::open_in_memory()?;
        run_migrations(&conn)?;
        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    fn lock(&self) -> Result<std::sync::MutexGuard<'_, Connection>, DbError> {
        self.conn.lock().map_err(|_| DbError::LockPoisoned)
    }

    // -------------------------------------------------------------------------
    // Snippets CRUD
    // -------------------------------------------------------------------------

    pub fn create_snippet(&self, input: CreateSnippetInput) -> Result<Snippet, DbError> {
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;

        let id = Uuid::new_v4().to_string();
        let now = Utc::now().to_rfc3339();
        let item_type = normalize_item_type(&input.item_type);
        let title = if input.title.trim().is_empty() {
            if item_type == "secret" {
                "Untitled Secret".to_string()
            } else {
                "Untitled Snippet".to_string()
            }
        } else {
            input.title.trim().to_string()
        };

        tx.execute(
            "INSERT INTO snippets (id, folder_id, title, notes, item_type, is_favorite, is_deleted, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?8)",
            params![
                id,
                input.folder_id,
                title,
                input.notes,
                item_type,
                if input.is_favorite { 1 } else { 0 },
                now,
                now
            ],
        )?;

        let fragments_input = if input.fragments.is_empty() {
            if item_type == "secret" {
                vec![FragmentInput {
                    id: None,
                    label: ".env".to_string(),
                    language: "ini".to_string(),
                    code: String::new(),
                    sort_order: Some(0),
                }]
            } else {
                vec![FragmentInput {
                    id: None,
                    label: "main.ts".to_string(),
                    language: "typescript".to_string(),
                    code: String::new(),
                    sort_order: Some(0),
                }]
            }
        } else {
            input.fragments
        };

        for (idx, frag) in fragments_input.into_iter().enumerate() {
            let frag_id = frag.id.unwrap_or_else(|| Uuid::new_v4().to_string());
            let label = if frag.label.trim().is_empty() {
                format!("fragment-{}", idx + 1)
            } else {
                frag.label.trim().to_string()
            };
            let language = if frag.language.trim().is_empty() {
                "plaintext".to_string()
            } else {
                frag.language.trim().to_lowercase()
            };
            let sort_order = frag.sort_order.unwrap_or(idx as i64);

            tx.execute(
                "INSERT INTO fragments (id, snippet_id, label, language, code, sort_order)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![frag_id, id, label, language, frag.code, sort_order],
            )?;
        }

        Self::set_snippet_tags_tx(&tx, &id, &input.tag_names)?;
        Self::sync_snippet_fts_tx(&tx, &id)?;

        tx.commit()?;
        Self::fetch_snippet_by_id(&conn, &id)?
            .ok_or_else(|| DbError::NotFound(format!("Snippet {id}")))
    }

    pub fn update_snippet(&self, input: UpdateSnippetInput) -> Result<Snippet, DbError> {
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;

        let exists: bool = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM snippets WHERE id = ?1)",
            params![input.id],
            |row| row.get(0),
        )?;
        if !exists {
            return Err(DbError::NotFound(format!("Snippet {}", input.id)));
        }

        let now = Utc::now().to_rfc3339();

        if let Some(folder_opt) = input.folder_id {
            tx.execute(
                "UPDATE snippets SET folder_id = ?1, updated_at = ?2 WHERE id = ?3",
                params![folder_opt, now, input.id],
            )?;
        }
        if let Some(title) = input.title {
            tx.execute(
                "UPDATE snippets SET title = ?1, updated_at = ?2 WHERE id = ?3",
                params![title, now, input.id],
            )?;
        }
        if let Some(notes) = input.notes {
            tx.execute(
                "UPDATE snippets SET notes = ?1, updated_at = ?2 WHERE id = ?3",
                params![notes, now, input.id],
            )?;
        }
        if let Some(item_type) = input.item_type {
            let clean_type = normalize_item_type(&item_type);
            tx.execute(
                "UPDATE snippets SET item_type = ?1, updated_at = ?2 WHERE id = ?3",
                params![clean_type, now, input.id],
            )?;
        }
        if let Some(is_favorite) = input.is_favorite {
            tx.execute(
                "UPDATE snippets SET is_favorite = ?1, updated_at = ?2 WHERE id = ?3",
                params![if is_favorite { 1 } else { 0 }, now, input.id],
            )?;
        }
        if let Some(is_deleted) = input.is_deleted {
            tx.execute(
                "UPDATE snippets SET is_deleted = ?1, updated_at = ?2 WHERE id = ?3",
                params![if is_deleted { 1 } else { 0 }, now, input.id],
            )?;
        }

        if let Some(fragments) = input.fragments {
            tx.execute(
                "DELETE FROM fragments WHERE snippet_id = ?1",
                params![input.id],
            )?;
            let list = if fragments.is_empty() {
                vec![FragmentInput {
                    id: None,
                    label: "fragment-1".to_string(),
                    language: "plaintext".to_string(),
                    code: String::new(),
                    sort_order: Some(0),
                }]
            } else {
                fragments
            };
            for (idx, frag) in list.into_iter().enumerate() {
                let frag_id = frag.id.unwrap_or_else(|| Uuid::new_v4().to_string());
                let label = if frag.label.trim().is_empty() {
                    format!("fragment-{}", idx + 1)
                } else {
                    frag.label.trim().to_string()
                };
                let language = if frag.language.trim().is_empty() {
                    "plaintext".to_string()
                } else {
                    frag.language.trim().to_lowercase()
                };
                let sort_order = frag.sort_order.unwrap_or(idx as i64);
                tx.execute(
                    "INSERT INTO fragments (id, snippet_id, label, language, code, sort_order)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![frag_id, input.id, label, language, frag.code, sort_order],
                )?;
            }
            tx.execute(
                "UPDATE snippets SET updated_at = ?1 WHERE id = ?2",
                params![now, input.id],
            )?;
        }

        if let Some(tag_names) = input.tag_names {
            Self::set_snippet_tags_tx(&tx, &input.id, &tag_names)?;
            tx.execute(
                "UPDATE snippets SET updated_at = ?1 WHERE id = ?2",
                params![now, input.id],
            )?;
        }

        Self::sync_snippet_fts_tx(&tx, &input.id)?;
        tx.commit()?;

        Self::fetch_snippet_by_id(&conn, &input.id)?
            .ok_or_else(|| DbError::NotFound(format!("Snippet {}", input.id)))
    }

    pub fn get_snippet(&self, id: &str) -> Result<Snippet, DbError> {
        let conn = self.lock()?;
        Self::fetch_snippet_by_id(&conn, id)?
            .ok_or_else(|| DbError::NotFound(format!("Snippet {id}")))
    }

    pub fn duplicate_snippet(&self, id: &str) -> Result<Snippet, DbError> {
        let existing = self.get_snippet(id)?;
        let input = CreateSnippetInput {
            folder_id: existing.folder_id,
            title: format!("{} (Copy)", existing.title),
            notes: existing.notes,
            item_type: existing.item_type,
            is_favorite: existing.is_favorite,
            fragments: existing
                .fragments
                .into_iter()
                .map(|f| FragmentInput {
                    id: None,
                    label: f.label,
                    language: f.language,
                    code: f.code,
                    sort_order: Some(f.sort_order),
                })
                .collect(),
            tag_names: existing.tags.into_iter().map(|t| t.name).collect(),
        };
        self.create_snippet(input)
    }

    pub fn soft_delete_snippet(&self, id: &str) -> Result<Snippet, DbError> {
        self.update_snippet(UpdateSnippetInput {
            id: id.to_string(),
            folder_id: None,
            title: None,
            notes: None,
            item_type: None,
            is_favorite: None,
            is_deleted: Some(true),
            fragments: None,
            tag_names: None,
        })
    }

    pub fn restore_snippet(&self, id: &str) -> Result<Snippet, DbError> {
        self.update_snippet(UpdateSnippetInput {
            id: id.to_string(),
            folder_id: None,
            title: None,
            notes: None,
            item_type: None,
            is_favorite: None,
            is_deleted: Some(false),
            fragments: None,
            tag_names: None,
        })
    }

    pub fn permanently_delete_snippet(&self, id: &str) -> Result<(), DbError> {
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;
        tx.execute("DELETE FROM snippets_fts WHERE snippet_id = ?1", params![id])?;
        let affected = tx.execute("DELETE FROM snippets WHERE id = ?1", params![id])?;
        tx.commit()?;
        if affected == 0 {
            return Err(DbError::NotFound(format!("Snippet {id}")));
        }
        Ok(())
    }

    pub fn empty_trash(&self) -> Result<usize, DbError> {
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;
        tx.execute(
            "DELETE FROM snippets_fts WHERE snippet_id IN (SELECT id FROM snippets WHERE is_deleted = 1)",
            [],
        )?;
        let count = tx.execute("DELETE FROM snippets WHERE is_deleted = 1", [])?;
        tx.commit()?;
        Ok(count)
    }

    // -------------------------------------------------------------------------
    // Search (SQLite FTS5 + #tag + folder/view/language filters)
    // -------------------------------------------------------------------------

    pub fn search_snippets(&self, query: SearchQuery) -> Result<Vec<Snippet>, DbError> {
        let conn = self.lock()?;

        let raw_query = query.query.unwrap_or_default();
        let (inline_tags, fts_expr) = parse_search_input(&raw_query);

        let view = query.view.as_deref().unwrap_or("all");
        let is_trash = view == "trash";

        let mut sql = String::from(
            "SELECT s.id, s.folder_id, s.title, s.notes, s.item_type, s.is_favorite, s.is_deleted, s.created_at, s.updated_at
             FROM snippets s ",
        );

        let mut where_clauses: Vec<String> = Vec::new();
        let mut bind_values: Vec<String> = Vec::new();

        if let Some(ref fts) = fts_expr {
            sql.push_str("INNER JOIN snippets_fts fts ON fts.snippet_id = s.id ");
            bind_values.push(fts.clone());
            where_clauses.push(format!("snippets_fts MATCH ?{}", bind_values.len()));
        }

        if is_trash {
            where_clauses.push("s.is_deleted = 1".to_string());
        } else {
            where_clauses.push("s.is_deleted = 0".to_string());
            match view {
                "favorites" => where_clauses.push("s.is_favorite = 1".to_string()),
                "secrets" => where_clauses.push("s.item_type = 'secret'".to_string()),
                "uncategorized" => where_clauses.push("s.folder_id IS NULL".to_string()),
                _ => {}
            }
        }

        if let Some(ref folder_id) = query.folder_id {
            if !folder_id.is_empty() {
                // Include descendant folders recursively
                bind_values.push(folder_id.clone());
                let idx = bind_values.len();
                where_clauses.push(format!(
                    "s.folder_id IN (
                        WITH RECURSIVE sub(id) AS (
                            SELECT ?{idx}
                            UNION ALL
                            SELECT f.id FROM folders f INNER JOIN sub ON f.parent_id = sub.id
                        )
                        SELECT id FROM sub
                    )"
                ));
            }
        }

        if let Some(ref tag_id) = query.tag_id {
            if !tag_id.is_empty() {
                bind_values.push(tag_id.clone());
                let idx = bind_values.len();
                where_clauses.push(format!(
                    "EXISTS (SELECT 1 FROM snippet_tags st WHERE st.snippet_id = s.id AND st.tag_id = ?{idx})"
                ));
            }
        }

        for tag_name in &inline_tags {
            bind_values.push(format!("{}%", tag_name.to_lowercase()));
            let idx = bind_values.len();
            where_clauses.push(format!(
                "EXISTS (
                    SELECT 1 FROM snippet_tags st
                    INNER JOIN tags t ON t.id = st.tag_id
                    WHERE st.snippet_id = s.id AND LOWER(t.name) LIKE ?{idx}
                )"
            ));
        }

        if let Some(ref lang) = query.language {
            if !lang.is_empty() && lang != "all" {
                bind_values.push(lang.to_lowercase());
                let idx = bind_values.len();
                where_clauses.push(format!(
                    "EXISTS (SELECT 1 FROM fragments fr WHERE fr.snippet_id = s.id AND LOWER(fr.language) = ?{idx})"
                ));
            }
        }

        if !where_clauses.is_empty() {
            sql.push_str("WHERE ");
            sql.push_str(&where_clauses.join(" AND "));
            sql.push(' ');
        }

        let order_by = match query.sort_by.as_deref() {
            Some("created") => "ORDER BY s.created_at DESC",
            Some("title") => "ORDER BY LOWER(s.title) ASC",
            Some("oldest") => "ORDER BY s.updated_at ASC",
            _ => {
                if fts_expr.is_some() {
                    "ORDER BY bm25(snippets_fts, 0.0, 5.0, 2.0, 4.0, 1.5), s.updated_at DESC"
                } else {
                    "ORDER BY s.updated_at DESC"
                }
            }
        };
        sql.push_str(order_by);

        let mut stmt = conn.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = bind_values
            .iter()
            .map(|v| v as &dyn rusqlite::ToSql)
            .collect();

        let base_snippets: Vec<Snippet> = stmt
            .query_map(params_refs.as_slice(), |row| {
                Ok(Snippet {
                    id: row.get(0)?,
                    folder_id: row.get(1)?,
                    title: row.get(2)?,
                    notes: row.get(3)?,
                    item_type: row.get(4)?,
                    is_favorite: row.get::<_, i64>(5)? != 0,
                    is_deleted: row.get::<_, i64>(6)? != 0,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                    fragments: Vec::new(),
                    tags: Vec::new(),
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Self::hydrate_snippets(&conn, base_snippets)
    }

    pub fn get_library_counts(&self) -> Result<LibraryCounts, DbError> {
        let conn = self.lock()?;
        let all: i64 = conn.query_row(
            "SELECT COUNT(*) FROM snippets WHERE is_deleted = 0",
            [],
            |r| r.get(0),
        )?;
        let favorites: i64 = conn.query_row(
            "SELECT COUNT(*) FROM snippets WHERE is_deleted = 0 AND is_favorite = 1",
            [],
            |r| r.get(0),
        )?;
        let secrets: i64 = conn.query_row(
            "SELECT COUNT(*) FROM snippets WHERE is_deleted = 0 AND item_type = 'secret'",
            [],
            |r| r.get(0),
        )?;
        let uncategorized: i64 = conn.query_row(
            "SELECT COUNT(*) FROM snippets WHERE is_deleted = 0 AND folder_id IS NULL",
            [],
            |r| r.get(0),
        )?;
        let trash: i64 = conn.query_row(
            "SELECT COUNT(*) FROM snippets WHERE is_deleted = 1",
            [],
            |r| r.get(0),
        )?;

        Ok(LibraryCounts {
            all,
            favorites,
            secrets,
            uncategorized,
            trash,
        })
    }

    // -------------------------------------------------------------------------
    // Folders Management
    // -------------------------------------------------------------------------

    pub fn list_folders(&self) -> Result<Vec<Folder>, DbError> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT f.id, f.name, f.parent_id, f.icon, f.sort_order, f.created_at,
                    (SELECT COUNT(*) FROM snippets s WHERE s.folder_id = f.id AND s.is_deleted = 0) AS snippet_count
             FROM folders f
             ORDER BY f.sort_order ASC, LOWER(f.name) ASC",
        )?;

        let rows = stmt
            .query_map([], |row| {
                Ok(Folder {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    parent_id: row.get(2)?,
                    icon: row.get(3)?,
                    sort_order: row.get(4)?,
                    created_at: row.get(5)?,
                    snippet_count: row.get(6)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(rows)
    }

    pub fn manage_folders(&self, mutation: FolderMutation) -> Result<Option<Folder>, DbError> {
        let conn = self.lock()?;
        match mutation.action.as_str() {
            "create" => {
                let name = mutation
                    .name
                    .map(|n| n.trim().to_string())
                    .filter(|n| !n.is_empty())
                    .ok_or_else(|| DbError::InvalidInput("Folder name is required".into()))?;
                let id = Uuid::new_v4().to_string();
                let parent_id = mutation.parent_id.flatten();
                let icon = mutation.icon.unwrap_or_else(|| "folder".to_string());
                let sort_order = mutation.sort_order.unwrap_or(0);
                let now = Utc::now().to_rfc3339();

                conn.execute(
                    "INSERT INTO folders (id, name, parent_id, icon, sort_order, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![id, name, parent_id, icon, sort_order, now],
                )?;

                Ok(Some(Folder {
                    id,
                    name,
                    parent_id,
                    icon,
                    sort_order,
                    created_at: now,
                    snippet_count: 0,
                }))
            }
            "update" => {
                let id = mutation
                    .id
                    .ok_or_else(|| DbError::InvalidInput("Folder id is required".into()))?;

                if let Some(name) = mutation.name {
                    let trimmed = name.trim();
                    if trimmed.is_empty() {
                        return Err(DbError::InvalidInput("Folder name cannot be empty".into()));
                    }
                    conn.execute(
                        "UPDATE folders SET name = ?1 WHERE id = ?2",
                        params![trimmed, id],
                    )?;
                }
                if let Some(parent_opt) = mutation.parent_id {
                    if parent_opt.as_deref() == Some(id.as_str()) {
                        return Err(DbError::InvalidInput(
                            "Folder cannot be its own parent".into(),
                        ));
                    }
                    conn.execute(
                        "UPDATE folders SET parent_id = ?1 WHERE id = ?2",
                        params![parent_opt, id],
                    )?;
                }
                if let Some(icon) = mutation.icon {
                    conn.execute(
                        "UPDATE folders SET icon = ?1 WHERE id = ?2",
                        params![icon, id],
                    )?;
                }
                if let Some(sort_order) = mutation.sort_order {
                    conn.execute(
                        "UPDATE folders SET sort_order = ?1 WHERE id = ?2",
                        params![sort_order, id],
                    )?;
                }

                let folder = conn
                    .query_row(
                        "SELECT f.id, f.name, f.parent_id, f.icon, f.sort_order, f.created_at,
                                (SELECT COUNT(*) FROM snippets s WHERE s.folder_id = f.id AND s.is_deleted = 0)
                         FROM folders f WHERE f.id = ?1",
                        params![id],
                        |row| {
                            Ok(Folder {
                                id: row.get(0)?,
                                name: row.get(1)?,
                                parent_id: row.get(2)?,
                                icon: row.get(3)?,
                                sort_order: row.get(4)?,
                                created_at: row.get(5)?,
                                snippet_count: row.get(6)?,
                            })
                        },
                    )
                    .optional()?
                    .ok_or_else(|| DbError::NotFound(format!("Folder {id}")))?;
                Ok(Some(folder))
            }
            "delete" => {
                let id = mutation
                    .id
                    .ok_or_else(|| DbError::InvalidInput("Folder id is required".into()))?;
                let affected = conn.execute("DELETE FROM folders WHERE id = ?1", params![id])?;
                if affected == 0 {
                    return Err(DbError::NotFound(format!("Folder {id}")));
                }
                Ok(None)
            }
            other => Err(DbError::InvalidInput(format!(
                "Unknown folder action: {other}"
            ))),
        }
    }

    // -------------------------------------------------------------------------
    // Tags Management
    // -------------------------------------------------------------------------

    pub fn list_tags(&self) -> Result<Vec<Tag>, DbError> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT t.id, t.name, t.color,
                    (SELECT COUNT(*) FROM snippet_tags st
                     INNER JOIN snippets s ON s.id = st.snippet_id
                     WHERE st.tag_id = t.id AND s.is_deleted = 0) AS snippet_count
             FROM tags t
             ORDER BY snippet_count DESC, LOWER(t.name) ASC",
        )?;

        let rows = stmt
            .query_map([], |row| {
                Ok(Tag {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    color: row.get(2)?,
                    snippet_count: row.get(3)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(rows)
    }

    pub fn manage_tags(&self, mutation: TagMutation) -> Result<Option<Tag>, DbError> {
        let mut conn = self.lock()?;
        match mutation.action.as_str() {
            "create" => {
                let name = mutation
                    .name
                    .map(|n| normalize_tag_name(&n))
                    .filter(|n| !n.is_empty())
                    .ok_or_else(|| DbError::InvalidInput("Tag name is required".into()))?;

                if let Some(existing) = conn
                    .query_row(
                        "SELECT id, name, color FROM tags WHERE LOWER(name) = LOWER(?1)",
                        params![name],
                        |row| {
                            Ok(Tag {
                                id: row.get(0)?,
                                name: row.get(1)?,
                                color: row.get(2)?,
                                snippet_count: 0,
                            })
                        },
                    )
                    .optional()?
                {
                    return Ok(Some(existing));
                }

                let id = Uuid::new_v4().to_string();
                let color = mutation.color.unwrap_or_else(|| pick_tag_color(&name));
                conn.execute(
                    "INSERT INTO tags (id, name, color) VALUES (?1, ?2, ?3)",
                    params![id, name, color],
                )?;
                Ok(Some(Tag {
                    id,
                    name,
                    color,
                    snippet_count: 0,
                }))
            }
            "update" => {
                let id = mutation
                    .id
                    .ok_or_else(|| DbError::InvalidInput("Tag id is required".into()))?;
                let tx = conn.transaction()?;

                if let Some(name) = mutation.name {
                    let clean = normalize_tag_name(&name);
                    if clean.is_empty() {
                        return Err(DbError::InvalidInput("Tag name cannot be empty".into()));
                    }
                    tx.execute("UPDATE tags SET name = ?1 WHERE id = ?2", params![clean, id])?;
                }
                if let Some(color) = mutation.color {
                    tx.execute("UPDATE tags SET color = ?1 WHERE id = ?2", params![color, id])?;
                }

                // Re-sync FTS for snippets linked to this tag
                let snippet_ids: Vec<String> = {
                    let mut stmt =
                        tx.prepare("SELECT snippet_id FROM snippet_tags WHERE tag_id = ?1")?;
                    let ids = stmt
                        .query_map(params![id], |r| r.get(0))?
                        .collect::<Result<Vec<_>, _>>()?;
                    ids
                };
                for sid in &snippet_ids {
                    Self::sync_snippet_fts_tx(&tx, sid)?;
                }

                let tag = tx
                    .query_row(
                        "SELECT t.id, t.name, t.color,
                                (SELECT COUNT(*) FROM snippet_tags st
                                 INNER JOIN snippets s ON s.id = st.snippet_id
                                 WHERE st.tag_id = t.id AND s.is_deleted = 0)
                         FROM tags t WHERE t.id = ?1",
                        params![id],
                        |row| {
                            Ok(Tag {
                                id: row.get(0)?,
                                name: row.get(1)?,
                                color: row.get(2)?,
                                snippet_count: row.get(3)?,
                            })
                        },
                    )
                    .optional()?
                    .ok_or_else(|| DbError::NotFound(format!("Tag {id}")))?;
                tx.commit()?;
                Ok(Some(tag))
            }
            "delete" => {
                let id = mutation
                    .id
                    .ok_or_else(|| DbError::InvalidInput("Tag id is required".into()))?;
                let tx = conn.transaction()?;
                let snippet_ids: Vec<String> = {
                    let mut stmt =
                        tx.prepare("SELECT snippet_id FROM snippet_tags WHERE tag_id = ?1")?;
                    let ids = stmt
                        .query_map(params![id], |r| r.get(0))?
                        .collect::<Result<Vec<_>, _>>()?;
                    ids
                };
                let affected = tx.execute("DELETE FROM tags WHERE id = ?1", params![id])?;
                if affected == 0 {
                    return Err(DbError::NotFound(format!("Tag {id}")));
                }
                for sid in &snippet_ids {
                    Self::sync_snippet_fts_tx(&tx, sid)?;
                }
                tx.commit()?;
                Ok(None)
            }
            other => Err(DbError::InvalidInput(format!("Unknown tag action: {other}"))),
        }
    }

    // -------------------------------------------------------------------------
    // Export & Import (Local Backup & Portability)
    // -------------------------------------------------------------------------

    pub fn export_library_json(&self) -> Result<String, DbError> {
        let folders = self.list_folders()?;
        let tags = self.list_tags()?;

        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, folder_id, title, notes, item_type, is_favorite, is_deleted, created_at, updated_at
             FROM snippets
             ORDER BY updated_at DESC",
        )?;
        let base_snippets: Vec<Snippet> = stmt
            .query_map([], |row| {
                Ok(Snippet {
                    id: row.get(0)?,
                    folder_id: row.get(1)?,
                    title: row.get(2)?,
                    notes: row.get(3)?,
                    item_type: row.get(4)?,
                    is_favorite: row.get::<_, i64>(5)? != 0,
                    is_deleted: row.get::<_, i64>(6)? != 0,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                    fragments: Vec::new(),
                    tags: Vec::new(),
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        let snippets = Self::hydrate_snippets(&conn, base_snippets)?;

        let archive = ExportArchive {
            version: 1,
            exported_at: Utc::now().to_rfc3339(),
            folders,
            tags,
            snippets,
        };

        Ok(serde_json::to_string_pretty(&archive)?)
    }

    pub fn import_library_json(&self, json_str: &str) -> Result<ImportSummary, DbError> {
        let archive: ExportArchive = serde_json::from_str(json_str)?;
        let mut conn = self.lock()?;
        let tx = conn.transaction()?;

        let mut folders_imported = 0usize;
        let mut tags_imported = 0usize;
        let mut snippets_imported = 0usize;

        // Topological pass for folders so parents are inserted before children
        let mut remaining_folders = archive.folders;
        let mut inserted_folder_ids: HashSet<String> = {
            let mut stmt = tx.prepare("SELECT id FROM folders")?;
            let ids = stmt
                .query_map([], |r| r.get::<_, String>(0))?
                .collect::<Result<HashSet<_>, _>>()?;
            ids
        };

        for _ in 0..16 {
            if remaining_folders.is_empty() {
                break;
            }
            let mut next_round = Vec::new();
            let mut progressed = false;
            for folder in remaining_folders {
                let parent_ready = match &folder.parent_id {
                    None => true,
                    Some(pid) => inserted_folder_ids.contains(pid),
                };
                if parent_ready {
                    let changed = tx.execute(
                        "INSERT OR IGNORE INTO folders (id, name, parent_id, icon, sort_order, created_at)
                         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                        params![
                            folder.id,
                            folder.name,
                            folder.parent_id,
                            folder.icon,
                            folder.sort_order,
                            folder.created_at
                        ],
                    )?;
                    if changed > 0 {
                        folders_imported += 1;
                    }
                    inserted_folder_ids.insert(folder.id);
                    progressed = true;
                } else {
                    next_round.push(folder);
                }
            }
            remaining_folders = next_round;
            if !progressed {
                // Insert any orphan folders with parent_id = None
                for folder in remaining_folders.drain(..) {
                    let changed = tx.execute(
                        "INSERT OR IGNORE INTO folders (id, name, parent_id, icon, sort_order, created_at)
                         VALUES (?1, ?2, NULL, ?3, ?4, ?5)",
                        params![
                            folder.id,
                            folder.name,
                            folder.icon,
                            folder.sort_order,
                            folder.created_at
                        ],
                    )?;
                    if changed > 0 {
                        folders_imported += 1;
                    }
                    inserted_folder_ids.insert(folder.id);
                }
            }
        }

        for tag in archive.tags {
            let clean = normalize_tag_name(&tag.name);
            if clean.is_empty() {
                continue;
            }
            let changed = tx.execute(
                "INSERT OR IGNORE INTO tags (id, name, color) VALUES (?1, ?2, ?3)",
                params![tag.id, clean, tag.color],
            )?;
            if changed > 0 {
                tags_imported += 1;
            }
        }

        for snippet in archive.snippets {
            let folder_id = snippet
                .folder_id
                .filter(|fid| inserted_folder_ids.contains(fid));
            let exists: bool = tx.query_row(
                "SELECT EXISTS(SELECT 1 FROM snippets WHERE id = ?1)",
                params![snippet.id],
                |r| r.get(0),
            )?;
            let snippet_id = if exists {
                Uuid::new_v4().to_string()
            } else {
                snippet.id.clone()
            };

            let item_type = normalize_item_type(&snippet.item_type);
            tx.execute(
                "INSERT INTO snippets (id, folder_id, title, notes, item_type, is_favorite, is_deleted, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    snippet_id,
                    folder_id,
                    snippet.title,
                    snippet.notes,
                    item_type,
                    if snippet.is_favorite { 1 } else { 0 },
                    if snippet.is_deleted { 1 } else { 0 },
                    snippet.created_at,
                    snippet.updated_at
                ],
            )?;

            for (idx, frag) in snippet.fragments.into_iter().enumerate() {
                let frag_id = if exists {
                    Uuid::new_v4().to_string()
                } else {
                    frag.id
                };
                tx.execute(
                    "INSERT INTO fragments (id, snippet_id, label, language, code, sort_order)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![
                        frag_id,
                        snippet_id,
                        frag.label,
                        frag.language,
                        frag.code,
                        if frag.sort_order >= 0 {
                            frag.sort_order
                        } else {
                            idx as i64
                        }
                    ],
                )?;
            }

            let tag_names: Vec<String> = snippet.tags.into_iter().map(|t| t.name).collect();
            Self::set_snippet_tags_tx(&tx, &snippet_id, &tag_names)?;
            Self::sync_snippet_fts_tx(&tx, &snippet_id)?;
            snippets_imported += 1;
        }

        tx.commit()?;

        Ok(ImportSummary {
            folders_imported,
            tags_imported,
            snippets_imported,
        })
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    fn set_snippet_tags_tx(
        tx: &rusqlite::Transaction<'_>,
        snippet_id: &str,
        tag_names: &[String],
    ) -> Result<(), DbError> {
        tx.execute(
            "DELETE FROM snippet_tags WHERE snippet_id = ?1",
            params![snippet_id],
        )?;

        let mut seen = HashSet::new();
        for raw_name in tag_names {
            let clean = normalize_tag_name(raw_name);
            if clean.is_empty() || !seen.insert(clean.to_lowercase()) {
                continue;
            }

            let tag_id: String = match tx
                .query_row(
                    "SELECT id FROM tags WHERE LOWER(name) = LOWER(?1)",
                    params![clean],
                    |row| row.get(0),
                )
                .optional()?
            {
                Some(existing_id) => existing_id,
                None => {
                    let new_id = Uuid::new_v4().to_string();
                    let color = pick_tag_color(&clean);
                    tx.execute(
                        "INSERT INTO tags (id, name, color) VALUES (?1, ?2, ?3)",
                        params![new_id, clean, color],
                    )?;
                    new_id
                }
            };

            tx.execute(
                "INSERT OR IGNORE INTO snippet_tags (snippet_id, tag_id) VALUES (?1, ?2)",
                params![snippet_id, tag_id],
            )?;
        }

        Ok(())
    }

    fn sync_snippet_fts_tx(
        tx: &rusqlite::Transaction<'_>,
        snippet_id: &str,
    ) -> Result<(), DbError> {
        tx.execute(
            "DELETE FROM snippets_fts WHERE snippet_id = ?1",
            params![snippet_id],
        )?;

        let snippet_row: Option<(String, String, String)> = tx
            .query_row(
                "SELECT title, notes, item_type FROM snippets WHERE id = ?1",
                params![snippet_id],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .optional()?;

        let Some((title, notes, item_type)) = snippet_row else {
            return Ok(());
        };

        let tags_text: String = {
            let mut stmt = tx.prepare(
                "SELECT t.name FROM tags t
                 INNER JOIN snippet_tags st ON st.tag_id = t.id
                 WHERE st.snippet_id = ?1
                 ORDER BY LOWER(t.name) ASC",
            )?;
            let names: Vec<String> = stmt
                .query_map(params![snippet_id], |r| r.get(0))?
                .collect::<Result<Vec<_>, _>>()?;
            names.join(" ")
        };

        let is_secret = item_type == "secret";
        let code_text: String = {
            let mut stmt = tx.prepare(
                "SELECT label, language, code FROM fragments
                 WHERE snippet_id = ?1
                 ORDER BY sort_order ASC",
            )?;
            let parts: Vec<String> = stmt
                .query_map(params![snippet_id], |r| {
                    let label: String = r.get(0)?;
                    let lang: String = r.get(1)?;
                    let code: String = r.get(2)?;
                    if is_secret {
                        // Never index secret values in FTS5; keep only key/file labels searchable
                        Ok(format!("{label} {lang}"))
                    } else {
                        Ok(format!("{label} {lang}\n{code}"))
                    }
                })?
                .collect::<Result<Vec<_>, _>>()?;
            parts.join("\n\n")
        };

        tx.execute(
            "INSERT INTO snippets_fts (snippet_id, title, notes, tags, code)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![snippet_id, title, notes, tags_text, code_text],
        )?;

        Ok(())
    }

    fn fetch_snippet_by_id(conn: &Connection, id: &str) -> Result<Option<Snippet>, DbError> {
        let base = conn
            .query_row(
                "SELECT id, folder_id, title, notes, item_type, is_favorite, is_deleted, created_at, updated_at
                 FROM snippets WHERE id = ?1",
                params![id],
                |row| {
                    Ok(Snippet {
                        id: row.get(0)?,
                        folder_id: row.get(1)?,
                        title: row.get(2)?,
                        notes: row.get(3)?,
                        item_type: row.get(4)?,
                        is_favorite: row.get::<_, i64>(5)? != 0,
                        is_deleted: row.get::<_, i64>(6)? != 0,
                        created_at: row.get(7)?,
                        updated_at: row.get(8)?,
                        fragments: Vec::new(),
                        tags: Vec::new(),
                    })
                },
            )
            .optional()?;

        let Some(snippet) = base else {
            return Ok(None);
        };

        let mut hydrated = Self::hydrate_snippets(conn, vec![snippet])?;
        Ok(hydrated.pop())
    }

    fn hydrate_snippets(conn: &Connection, mut snippets: Vec<Snippet>) -> Result<Vec<Snippet>, DbError> {
        if snippets.is_empty() {
            return Ok(snippets);
        }

        let mut frag_map: HashMap<String, Vec<Fragment>> = HashMap::new();
        {
            let mut stmt = conn.prepare(
                "SELECT id, snippet_id, label, language, code, sort_order
                 FROM fragments
                 ORDER BY sort_order ASC",
            )?;
            let rows = stmt.query_map([], |row| {
                Ok(Fragment {
                    id: row.get(0)?,
                    snippet_id: row.get(1)?,
                    label: row.get(2)?,
                    language: row.get(3)?,
                    code: row.get(4)?,
                    sort_order: row.get(5)?,
                })
            })?;
            for frag in rows {
                let frag = frag?;
                frag_map
                    .entry(frag.snippet_id.clone())
                    .or_default()
                    .push(frag);
            }
        }

        let mut tag_map: HashMap<String, Vec<Tag>> = HashMap::new();
        {
            let mut stmt = conn.prepare(
                "SELECT st.snippet_id, t.id, t.name, t.color
                 FROM snippet_tags st
                 INNER JOIN tags t ON t.id = st.tag_id
                 ORDER BY LOWER(t.name) ASC",
            )?;
            let rows = stmt.query_map([], |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    Tag {
                        id: row.get(1)?,
                        name: row.get(2)?,
                        color: row.get(3)?,
                        snippet_count: 0,
                    },
                ))
            })?;
            for item in rows {
                let (sid, tag) = item?;
                tag_map.entry(sid).or_default().push(tag);
            }
        }

        for snippet in &mut snippets {
            if let Some(frags) = frag_map.remove(&snippet.id) {
                snippet.fragments = frags;
            }
            if let Some(tags) = tag_map.remove(&snippet.id) {
                snippet.tags = tags;
            }
        }

        Ok(snippets)
    }
}

fn normalize_item_type(raw: &str) -> String {
    if raw.trim().eq_ignore_ascii_case("secret") {
        "secret".to_string()
    } else {
        "snippet".to_string()
    }
}

fn normalize_tag_name(raw: &str) -> String {
    raw.trim().trim_start_matches('#').trim().to_string()
}

fn pick_tag_color(name: &str) -> String {
    let hash: usize = name
        .bytes()
        .fold(0usize, |acc, b| acc.wrapping_mul(31).wrapping_add(b as usize));
    TAG_PALETTE[hash % TAG_PALETTE.len()].to_string()
}

pub fn parse_search_input(raw: &str) -> (Vec<String>, Option<String>) {
    let mut inline_tags = Vec::new();
    let mut terms = Vec::new();

    for token in raw.split_whitespace() {
        if let Some(rest) = token.strip_prefix('#') {
            let cleaned: String = rest
                .chars()
                .filter(|c| c.is_alphanumeric() || matches!(c, '_' | '-' | '.'))
                .collect();
            if !cleaned.is_empty() {
                inline_tags.push(cleaned);
            }
        } else {
            let cleaned: String = token
                .chars()
                .filter(|c| c.is_alphanumeric() || matches!(c, '_' | '-' | '.'))
                .collect();
            if !cleaned.is_empty() {
                terms.push(format!("\"{cleaned}\"*"));
            }
        }
    }

    let fts_expr = if terms.is_empty() {
        None
    } else {
        Some(terms.join(" AND "))
    };

    (inline_tags, fts_expr)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::seed::seed_if_empty;

    #[test]
    fn fresh_database_starts_completely_empty() {
        let db = Database::open_in_memory().expect("open in-memory db");
        let counts = db.get_library_counts().expect("counts");
        assert_eq!(counts.all, 0);
        assert_eq!(counts.favorites, 0);
        assert_eq!(counts.uncategorized, 0);
        assert_eq!(counts.trash, 0);
        assert!(db.list_folders().expect("folders").is_empty());
        assert!(db.list_tags().expect("tags").is_empty());
    }

    #[test]
    fn migrations_and_seed_work() {
        let db = Database::open_in_memory().expect("open in-memory db");
        let seeded = seed_if_empty(&db).expect("seed");
        assert!(seeded);

        let seeded_again = seed_if_empty(&db).expect("seed again");
        assert!(!seeded_again);

        let counts = db.get_library_counts().expect("counts");
        assert_eq!(counts.all, 6);
        assert_eq!(counts.favorites, 2);
        assert_eq!(counts.uncategorized, 1);
        assert_eq!(counts.trash, 0);
    }

    #[test]
    fn fts5_search_matches_title_code_notes_and_inline_tags() {
        let db = Database::open_in_memory().expect("open");
        seed_if_empty(&db).expect("seed");

        // Search inside fragment code
        let code_hits = db
            .search_snippets(SearchQuery {
                query: Some("useDebounce".into()),
                ..Default::default()
            })
            .expect("search code");
        assert_eq!(code_hits.len(), 1);
        assert!(code_hits[0].title.contains("Debounced"));

        // Search inside notes
        let note_hits = db
            .search_snippets(SearchQuery {
                query: Some("AbortController".into()),
                ..Default::default()
            })
            .expect("search notes");
        assert_eq!(note_hits.len(), 1);

        // Search by #tag syntax
        let tag_hits = db
            .search_snippets(SearchQuery {
                query: Some("#rust".into()),
                ..Default::default()
            })
            .expect("search #tag");
        assert_eq!(tag_hits.len(), 1);
        assert!(tag_hits[0].title.contains("FTS5"));

        // Combined #tag + code prefix search
        let combo = db
            .search_snippets(SearchQuery {
                query: Some("#sqlite RECURSIVE".into()),
                ..Default::default()
            })
            .expect("combo search");
        assert_eq!(combo.len(), 1);
        assert!(combo[0].title.contains("Folder Tree"));
    }

    #[test]
    fn crud_duplicate_soft_delete_restore_and_permanent_delete() {
        let db = Database::open_in_memory().expect("open");
        let created = db
            .create_snippet(CreateSnippetInput {
                folder_id: None,
                title: "My Snippet".into(),
                notes: "Initial note".into(),
                item_type: "snippet".into(),
                is_favorite: false,
                fragments: vec![
                    FragmentInput {
                        id: None,
                        label: "index.ts".into(),
                        language: "typescript".into(),
                        code: "console.log('hello');".into(),
                        sort_order: Some(0),
                    },
                    FragmentInput {
                        id: None,
                        label: "styles.css".into(),
                        language: "css".into(),
                        code: ".app { color: white; }".into(),
                        sort_order: Some(1),
                    },
                ],
                tag_names: vec!["ts".into(), "demo".into()],
            })
            .expect("create");
        assert_eq!(created.fragments.len(), 2);
        assert_eq!(created.tags.len(), 2);

        // Update title & fragments
        let updated = db
            .update_snippet(UpdateSnippetInput {
                id: created.id.clone(),
                folder_id: None,
                title: Some("Renamed Snippet".into()),
                notes: Some("Updated note with magicword".into()),
                item_type: None,
                is_favorite: Some(true),
                is_deleted: None,
                fragments: None,
                tag_names: Some(vec!["ts".into(), "renamed".into()]),
            })
            .expect("update");
        assert_eq!(updated.title, "Renamed Snippet");
        assert!(updated.is_favorite);

        // FTS5 index reflects updated notes & tags
        let found = db
            .search_snippets(SearchQuery {
                query: Some("magicword #renamed".into()),
                ..Default::default()
            })
            .expect("search updated");
        assert_eq!(found.len(), 1);

        // Duplicate
        let dup = db.duplicate_snippet(&created.id).expect("dup");
        assert_eq!(dup.title, "Renamed Snippet (Copy)");
        assert_eq!(dup.fragments.len(), 2);

        // Soft delete -> Trash -> Restore -> Permanent delete
        db.soft_delete_snippet(&dup.id).expect("soft delete");
        assert_eq!(db.get_library_counts().expect("counts").trash, 1);
        db.restore_snippet(&dup.id).expect("restore");
        assert_eq!(db.get_library_counts().expect("counts").trash, 0);

        db.permanently_delete_snippet(&dup.id).expect("perm delete");
        assert!(db.get_snippet(&dup.id).is_err());
    }

    #[test]
    fn export_and_import_roundtrip() {
        let db1 = Database::open_in_memory().expect("db1");
        seed_if_empty(&db1).expect("seed");
        let exported = db1.export_library_json().expect("export");

        let db2 = Database::open_in_memory().expect("db2");
        let summary = db2.import_library_json(&exported).expect("import");
        assert_eq!(summary.snippets_imported, 6);
        assert!(summary.folders_imported >= 5);
        assert!(summary.tags_imported >= 10);

        let hits = db2
            .search_snippets(SearchQuery {
                query: Some("useDebounce".into()),
                ..Default::default()
            })
            .expect("fts after import");
        assert_eq!(hits.len(), 1);
    }

    #[test]
    fn nested_folder_filtering_includes_children() {
        let db = Database::open_in_memory().expect("db");
        seed_if_empty(&db).expect("seed");
        let folders = db.list_folders().expect("folders");
        let frontend = folders.iter().find(|f| f.name == "Frontend").unwrap();

        let results = db
            .search_snippets(SearchQuery {
                folder_id: Some(frontend.id.clone()),
                ..Default::default()
            })
            .expect("nested search");
        // Includes both Frontend direct snippet + React Hooks subfolder snippet
        assert_eq!(results.len(), 2);
    }

    #[test]
    fn json_update_can_clear_folder_to_uncategorized() {
        let db = Database::open_in_memory().expect("db");
        seed_if_empty(&db).expect("seed");
        let list = db.search_snippets(SearchQuery::default()).expect("list");
        let in_folder = list.iter().find(|s| s.folder_id.is_some()).unwrap();

        // Explicit folderId: null should unassign the folder
        let payload = serde_json::json!({
            "id": in_folder.id,
            "folderId": null
        });
        let input: UpdateSnippetInput = serde_json::from_value(payload).expect("deserialize");
        let updated = db.update_snippet(input).expect("update");
        assert!(updated.folder_id.is_none());

        // Omitted folderId should leave it unchanged after assigning back
        let payload2 = serde_json::json!({
            "id": in_folder.id,
            "folderId": in_folder.folder_id
        });
        let input2: UpdateSnippetInput = serde_json::from_value(payload2).expect("deserialize2");
        let updated2 = db.update_snippet(input2).expect("update2");
        assert_eq!(updated2.folder_id, in_folder.folder_id);

        let payload3 = serde_json::json!({
            "id": in_folder.id,
            "title": "Keep Folder"
        });
        let input3: UpdateSnippetInput = serde_json::from_value(payload3).expect("deserialize3");
        let updated3 = db.update_snippet(input3).expect("update3");
        assert_eq!(updated3.folder_id, in_folder.folder_id);
        assert_eq!(updated3.title, "Keep Folder");
    }

    #[test]
    fn secrets_are_filtered_counted_and_excluded_from_fts_code_index() {
        let db = Database::open_in_memory().expect("db");
        let secret = db
            .create_snippet(CreateSnippetInput {
                folder_id: None,
                title: "Production Stripe Key".into(),
                notes: "Billing service credentials".into(),
                item_type: "secret".into(),
                is_favorite: false,
                fragments: vec![FragmentInput {
                    id: None,
                    label: ".env.prod".into(),
                    language: "ini".into(),
                    code: "STRIPE_KEY=sk_live_super_secret_token_999".into(),
                    sort_order: Some(0),
                }],
                tag_names: vec!["billing".into()],
            })
            .expect("create secret");

        assert_eq!(secret.item_type, "secret");
        let counts = db.get_library_counts().expect("counts");
        assert_eq!(counts.secrets, 1);
        assert_eq!(counts.all, 1);

        // Found in secrets view and by title/tag
        let by_view = db
            .search_snippets(SearchQuery {
                view: Some("secrets".into()),
                ..Default::default()
            })
            .expect("secrets view");
        assert_eq!(by_view.len(), 1);

        let by_title = db
            .search_snippets(SearchQuery {
                query: Some("Stripe #billing".into()),
                ..Default::default()
            })
            .expect("title search");
        assert_eq!(by_title.len(), 1);

        // Secret raw value must NOT be indexed in FTS5
        let by_secret_value = db
            .search_snippets(SearchQuery {
                query: Some("sk_live_super_secret_token_999".into()),
                ..Default::default()
            })
            .expect("secret value search");
        assert!(by_secret_value.is_empty());
    }
}
