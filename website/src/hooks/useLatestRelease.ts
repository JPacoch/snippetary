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
  version: "v0.1.0",
  installer: {
    name: "Snippetary_0.1.0_x64-setup.exe",
    url: RELEASES_URL,
    sizeLabel: "3.8 MB",
  },
  portable: {
    name: "snippetary.exe",
    url: RELEASES_URL,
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
        const res = await fetch(
          "https://api.github.com/repos/JPacoch/snippetary/releases/latest",
          {
            headers: { Accept: "application/vnd.github+json" },
            signal: controller.signal,
          },
        );
        if (!res.ok) return;

        const data = (await res.json()) as GitHubReleaseResponse;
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
            : {
                ...DEFAULT_RELEASE.installer,
                url: releasePageUrl,
              },
          portable: portableAsset
            ? {
                name: portableAsset.name,
                url: portableAsset.browser_download_url,
                sizeLabel: formatBytes(portableAsset.size) || DEFAULT_RELEASE.portable.sizeLabel,
              }
            : {
                ...DEFAULT_RELEASE.portable,
                url: releasePageUrl,
              },
        });
      } catch {
        // Silently keep fallback links if offline or rate-limited
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return release;
}
