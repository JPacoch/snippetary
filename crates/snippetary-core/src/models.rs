use serde::{Deserialize, Deserializer, Serialize};

fn deserialize_double_option<'de, T, D>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    T: Deserialize<'de>,
    D: Deserializer<'de>,
{
    Option::<T>::deserialize(deserializer).map(Some)
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Folder {
    pub id: String,
    pub name: String,
    pub parent_id: Option<String>,
    pub icon: String,
    pub sort_order: i64,
    pub created_at: String,
    #[serde(default)]
    pub snippet_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Tag {
    pub id: String,
    pub name: String,
    pub color: String,
    #[serde(default)]
    pub snippet_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Fragment {
    pub id: String,
    pub snippet_id: String,
    pub label: String,
    pub language: String,
    pub code: String,
    pub sort_order: i64,
}

fn default_item_type() -> String {
    "snippet".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Snippet {
    pub id: String,
    pub folder_id: Option<String>,
    pub title: String,
    pub notes: String,
    #[serde(default = "default_item_type")]
    pub item_type: String,
    pub is_favorite: bool,
    pub is_deleted: bool,
    pub created_at: String,
    pub updated_at: String,
    pub fragments: Vec<Fragment>,
    pub tags: Vec<Tag>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FragmentInput {
    pub id: Option<String>,
    pub label: String,
    pub language: String,
    pub code: String,
    pub sort_order: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateSnippetInput {
    pub folder_id: Option<String>,
    pub title: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default = "default_item_type")]
    pub item_type: String,
    #[serde(default)]
    pub is_favorite: bool,
    #[serde(default)]
    pub fragments: Vec<FragmentInput>,
    #[serde(default)]
    pub tag_names: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSnippetInput {
    pub id: String,
    #[serde(default, deserialize_with = "deserialize_double_option")]
    pub folder_id: Option<Option<String>>,
    pub title: Option<String>,
    pub notes: Option<String>,
    pub item_type: Option<String>,
    pub is_favorite: Option<bool>,
    pub is_deleted: Option<bool>,
    pub fragments: Option<Vec<FragmentInput>>,
    pub tag_names: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SearchQuery {
    pub query: Option<String>,
    pub view: Option<String>,
    pub folder_id: Option<String>,
    pub tag_id: Option<String>,
    pub language: Option<String>,
    pub sort_by: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryCounts {
    pub all: i64,
    pub favorites: i64,
    pub secrets: i64,
    pub uncategorized: i64,
    pub trash: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderMutation {
    pub action: String,
    pub id: Option<String>,
    pub name: Option<String>,
    #[serde(default, deserialize_with = "deserialize_double_option")]
    pub parent_id: Option<Option<String>>,
    pub icon: Option<String>,
    pub sort_order: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TagMutation {
    pub action: String,
    pub id: Option<String>,
    pub name: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportArchive {
    pub version: u32,
    pub exported_at: String,
    pub folders: Vec<Folder>,
    pub tags: Vec<Tag>,
    pub snippets: Vec<Snippet>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportSummary {
    pub folders_imported: usize,
    pub tags_imported: usize,
    pub snippets_imported: usize,
}
