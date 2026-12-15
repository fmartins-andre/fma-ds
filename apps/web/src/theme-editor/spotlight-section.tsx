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
import { parseTextureSvg, textureLayer } from "@/lib/theme/texture";
import { TEXTURES } from "@/textures/index";
import { Section, SliderField, Toggle } from "./fields";

const FILLS = ["none", "flat", "gradient"] as const;
// The CSS default of --spotlight-gradient-mix; the schema caps the mix at 50%.
const MIX_DEFAULT = "25%";
const mixPercent = (value: number) => `${Math.min(50, Math.max(0, value))}%`;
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
  // The sidebar's own values; unset ones follow the general settings.
  const setSidebar = (patch: NonNullable<ThemeSpotlight["sidebar"]>) =>
    set({ sidebar: { ...spotlight?.sidebar, ...patch } });
  const tile =
    typeof texture === "string" ? TEXTURES.find((item) => item.name === texture) : texture;
  const layer = tile && textureLayer(tile, spotlight?.textureRotate);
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
      {spotlight?.fill === "gradient" && (
        <>
          <SliderField
            label={t(($) => $.other.spotlightGradientRotate)}
            value={spotlight.gradientRotate ?? 0}
            min={-180}
            max={180}
            step={5}
            unit="°"
            onChange={(value) => set({ gradientRotate: Math.min(180, Math.max(-180, value)) })}
          />
          <SliderField
            label={t(($) => $.other.spotlightGradientMix)}
            value={Number.parseFloat(spotlight.gradientMix ?? MIX_DEFAULT)}
            min={0}
            max={50}
            step={1}
            unit="%"
            onChange={(value) => set({ gradientMix: mixPercent(value) })}
          />
        </>
      )}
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
        <SliderField
          label={t(($) => $.other.spotlightTextureRotate)}
          value={spotlight?.textureRotate ?? 0}
          min={-180}
          max={180}
          step={5}
          unit="°"
          onChange={(value) => set({ textureRotate: Math.min(180, Math.max(-180, value)) })}
        />
      )}
      {layer && (
        <div
          data-testid="spotlight-tile"
          className="h-16 rounded-md border bg-foreground"
          style={{
            maskImage: layer.image,
            WebkitMaskImage: layer.image,
            maskSize: layer.size,
            WebkitMaskSize: layer.size,
          }}
        />
      )}
      {(["light", "dark"] as const).map((surface) => (
        <SliderField
          key={surface}
          label={t(($) => $.other.spotlightTextureOpacity[surface])}
          value={Math.round((spotlight?.textureOpacity?.[surface] ?? 1) * 100)}
          min={0}
          max={400}
          step={5}
          unit="%"
          onChange={(value) =>
            set({
              textureOpacity: {
                light: spotlight?.textureOpacity?.light ?? 1,
                dark: spotlight?.textureOpacity?.dark ?? 1,
                [surface]: Math.min(4, Math.max(0, value / 100)),
              },
            })
          }
        />
      ))}
      <Toggle
        label={t(($) => $.other.spotlightSidebar.customize)}
        isSelected={spotlight?.sidebar !== undefined}
        onChange={(on) => set({ sidebar: on ? {} : undefined })}
      />
      {spotlight?.sidebar && (
        <>
          {spotlight.fill === "gradient" && (
            <>
              <SliderField
                label={t(($) => $.other.spotlightSidebar.gradientRotate)}
                value={spotlight.sidebar.gradientRotate ?? spotlight.gradientRotate ?? 0}
                min={-180}
                max={180}
                step={5}
                unit="°"
                onChange={(value) =>
                  setSidebar({ gradientRotate: Math.min(180, Math.max(-180, value)) })
                }
              />
              <SliderField
                label={t(($) => $.other.spotlightSidebar.gradientMix)}
                value={Number.parseFloat(
                  spotlight.sidebar.gradientMix ?? spotlight.gradientMix ?? MIX_DEFAULT,
                )}
                min={0}
                max={50}
                step={1}
                unit="%"
                onChange={(value) => setSidebar({ gradientMix: mixPercent(value) })}
              />
            </>
          )}
          <SliderField
            label={t(($) => $.other.spotlightSidebar.textureOpacity)}
            value={Math.round((spotlight.sidebar.textureOpacity ?? 1) * 100)}
            min={0}
            max={400}
            step={5}
            unit="%"
            onChange={(value) =>
              setSidebar({ textureOpacity: Math.min(4, Math.max(0, value / 100)) })
            }
          />
        </>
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
