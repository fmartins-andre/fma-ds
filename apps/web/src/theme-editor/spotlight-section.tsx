import { type Dispatch, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileUpload, FileUploadError, FileUploadTrigger } from "@/core/file-upload/file-upload";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/select/select";
import type { Theme, ThemeEditorAction, ThemeSpotlight } from "@/lib/theme/index";
import { parseTextureSvg, textureDataUri } from "@/lib/theme/texture";
import { TEXTURES } from "@/textures/index";
import { Section } from "./fields";

const FILLS = ["none", "solid", "gradient"] as const;
const NO_TEXTURE = "none";
const IMPORTED = "imported";

export function SpotlightSection({
  theme,
  dispatch,
}: {
  theme: Theme;
  dispatch: Dispatch<ThemeEditorAction>;
}) {
  const { t } = useTranslation("themeEditor");
  const [error, setError] = useState<"not-svg" | "unsafe" | "no-size" | null>(null);
  const spotlight = theme.spotlight;
  const texture = spotlight?.texture;
  const set = (patch: Partial<ThemeSpotlight>) =>
    dispatch({
      type: "edit",
      update: (current) => ({
        ...current,
        spotlight: { fill: current.spotlight?.fill ?? "none", ...current.spotlight, ...patch },
      }),
      at: Date.now(),
    });
  const tile =
    typeof texture === "string" ? TEXTURES.find((item) => item.name === texture) : texture;
  const textureKey =
    texture === undefined ? NO_TEXTURE : typeof texture === "string" ? texture : IMPORTED;

  const importSvg = async ([entry]: { file: File | { name: string } }[]) => {
    const file = entry?.file;
    if (!(file instanceof File)) return;
    const parsed = parseTextureSvg(await file.text());
    if ("error" in parsed) return setError(parsed.error);
    setError(null);
    set({ texture: parsed });
  };

  return (
    <Section title={t(($) => $.other.spotlight)}>
      <p className="text-xs text-muted-foreground">{t(($) => $.other.spotlightNote)}</p>
      <Select
        aria-label={t(($) => $.other.spotlightFill)}
        selectedKey={spotlight?.fill ?? "none"}
        onSelectionChange={(key) => set({ fill: key as ThemeSpotlight["fill"] })}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FILLS.map((fill) => (
            <SelectItem key={fill} id={fill}>
              {t(($) => $.other.spotlightFills[fill])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        aria-label={t(($) => $.other.spotlightTexture)}
        selectedKey={textureKey}
        onSelectionChange={(key) => {
          setError(null);
          if (key === IMPORTED) return;
          set({ texture: key === NO_TEXTURE ? undefined : String(key) });
        }}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem id={NO_TEXTURE}>{t(($) => $.other.spotlightNoTexture)}</SelectItem>
          {TEXTURES.map((item) => (
            <SelectItem key={item.name} id={item.name}>
              {item.title}
            </SelectItem>
          ))}
          {typeof texture === "object" && (
            <SelectItem id={IMPORTED}>{t(($) => $.other.spotlightImported)}</SelectItem>
          )}
        </SelectContent>
      </Select>
      {tile && (
        <div
          data-testid="spotlight-tile"
          className="h-16 rounded-md border bg-foreground"
          style={{
            maskImage: textureDataUri(tile.svg),
            WebkitMaskImage: textureDataUri(tile.svg),
            maskSize: tile.size,
            WebkitMaskSize: tile.size,
          }}
        />
      )}
      <FileUpload accept=".svg,image/svg+xml" onFilesAdded={importSvg} className="gap-1">
        <FileUploadTrigger size="xs">{t(($) => $.other.spotlightImport)}</FileUploadTrigger>
        <FileUploadError className="text-xs" />
      </FileUpload>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {t(($) => $.other.spotlightErrors[error])}
        </p>
      )}
    </Section>
  );
}
