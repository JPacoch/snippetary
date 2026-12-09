import { useEffect, useState } from "react";
import { RELEASES_URL } from "../data/demoData";

export interface ReleaseAssetInfo {
  name: string;
  url: string;
  sizeLabel: string;
}

export interface LatestReleaseInfo {
  version: string;
  installer: ReleaseAssetInfo;
  portable: ReleaseAssetInfo;
  releasePageUrl: string;
  isLive: boolean;
}

const DEFAULT_RELEASE: LatestReleaseInfo = {
  version: "v1.1.2",
  installer: {
    name: "Snippetary_1.1.2_x64-setup.exe",
    url: `${RELEASES_URL}/download/Snippetary_1.1.2_x64-setup.exe`,
    sizeLabel: "3.8 MB",
  },
  portable: {
    name: "snippetary.exe",
    url: `${RELEASES_URL}/download/snippetary.exe`,
    sizeLabel: "14 MB",
  },
  releasePageUrl: RELEASES_URL,
  isLive: false,
};

interface GitHubAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
}

export function useLatestRelease(): LatestReleaseInfo {
  const [release, setRelease] = useState<LatestReleaseInfo>(DEFAULT_RELEASE);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        let data: GitHubReleaseResponse | null = null;
        const latestRes = await fetch(
          "https://api.github.com/repos/JPacoch/snippetary/releases/latest",
          {
            headers: { Accept: "application/vnd.github+json" },
            signal: controller.signal,
          },
        );
        if (latestRes.ok) {
          data = (await latestRes.json()) as GitHubReleaseResponse;
        } else {
          const listRes = await fetch(
            "https://api.github.com/repos/JPacoch/snippetary/releases?per_page=5",
            {
              headers: { Accept: "application/vnd.github+json" },
              signal: controller.signal,
            },
          );
          if (listRes.ok) {
            const list = (await listRes.json()) as GitHubReleaseResponse[];
            data = list.find((r) => Array.isArray(r.assets) && r.assets.length > 0) ?? null;
          }
        }
        if (!data) return;

        const assets = Array.isArray(data.assets) ? data.assets : [];

        const setupAsset = assets.find((a) =>
          a.name.toLowerCase().endsWith("setup.exe"),
        );
        const portableAsset = assets.find((a) => {
          const lower = a.name.toLowerCase();
          return lower.endsWith(".exe") && !lower.endsWith("setup.exe");
        });

        const releasePageUrl = data.html_url || RELEASES_URL;
        const version = data.tag_name || DEFAULT_RELEASE.version;

        setRelease({
          version,
          releasePageUrl,
          isLive: Boolean(setupAsset || portableAsset),
          installer: setupAsset
            ? {
                name: setupAsset.name,
                url: setupAsset.browser_download_url,
                sizeLabel: formatBytes(setupAsset.size) || DEFAULT_RELEASE.installer.sizeLabel,
              }
            : DEFAULT_RELEASE.installer,
          portable: portableAsset
            ? {
                name: portableAsset.name,
                url: portableAsset.browser_download_url,
                sizeLabel: formatBytes(portableAsset.size) || DEFAULT_RELEASE.portable.sizeLabel,
              }
            : DEFAULT_RELEASE.portable,
        });
      } catch {
        // Silently keep direct download fallback links if offline or rate-limited
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return release;
}
