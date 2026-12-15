// The app-sidebar block (packages/ds/src/blocks/app-sidebar) under the theme
// being edited: the only place the --sidebar-* tokens show up.

import {
  BookOpenIcon,
  BotIcon,
  BuildingIcon,
  FrameIcon,
  GalleryVerticalEndIcon,
  HomeIcon,
  MapIcon,
  Settings2Icon,
} from "lucide-react";
import { type ComponentProps, useState } from "react";
import { RouterProvider } from "react-aria-components";
import { Trans, useTranslation } from "react-i18next";
import {
  AppSidebar,
  AppSidebarItem,
  AppSidebarSection,
  AppSidebarSubItem,
  AppSidebarTeam,
  AppSidebarTeamSwitcher,
  AppSidebarUser,
} from "@/blocks/app-sidebar/app-sidebar";
import { Badge } from "@/core/badge/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/card/card";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/core/dropdown-menu/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/select/select";
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/core/sidebar/sidebar";
import { ToggleGroup, ToggleGroupItem } from "@/core/toggle-group/toggle-group";

type Variant = "sidebar" | "floating" | "inset";
type SpotlightTone = NonNullable<ComponentProps<typeof AppSidebar>["tone"]>;
// Where the spotlight gradient ends; "shade" (black or white) is no tone prop.
const TONES = ["shade", "sidebar-primary", "primary"] as const;

const TEAMS = [
  { name: "Acme Inc", plan: "Enterprise", logo: <GalleryVerticalEndIcon className="size-4" /> },
  { name: "Acme Corp.", plan: "Startup", logo: <BuildingIcon className="size-4" /> },
];

// Links only move a "current page" marker; nothing leaves the editor.
function useFakeRouter() {
  const [path, setPath] = useState("/home");
  return { path, navigate: (href: string) => setPath(href) };
}

// `gradient`: the theme's spotlight fill is a gradient, whose far end the tone picks.
export function SidebarPreview({ gradient }: { gradient: boolean }) {
  const [variant, setVariant] = useState<Variant>("sidebar");
  const [tone, setTone] = useState<SpotlightTone | undefined>();
  const { path, navigate } = useFakeRouter();
  const { t } = useTranslation("showcase");
  const [team, setTeam] = useState(TEAMS[0] ?? { name: "", plan: "", logo: null });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          <Trans
            t={t}
            i18nKey={($) => $.sidebar.lead}
            components={{ code: <code className="font-mono" /> }}
          />
        </p>
        <ToggleGroup
          aria-label={t(($) => $.sidebar.variant)}
          selectionMode="single"
          disallowEmptySelection
          variant="outline"
          size="sm"
          spacing={0}
          selectedKeys={[variant]}
          onSelectionChange={(keys) => {
            const [key] = [...keys];
            if (key) setVariant(key as Variant);
          }}
        >
          <ToggleGroupItem id="sidebar">{t(($) => $.sidebar.sidebar)}</ToggleGroupItem>
          <ToggleGroupItem id="floating">{t(($) => $.sidebar.floating)}</ToggleGroupItem>
          <ToggleGroupItem id="inset">{t(($) => $.sidebar.inset)}</ToggleGroupItem>
        </ToggleGroup>
        {gradient && (
          <Select
            aria-label={t(($) => $.sidebar.tone)}
            selectedKey={tone ?? "shade"}
            onSelectionChange={(key) =>
              setTone(key === "shade" ? undefined : (key as SpotlightTone))
            }
          >
            <SelectTrigger size="sm" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TONES.map((item) => (
                <SelectItem key={item} id={item}>
                  {t(($) => $.sidebar.tones[item])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {/*
        The sidebar is fixed to the viewport (h-svh) in a real app shell; here its
        className pins it inside this frame instead. transform makes the frame the
        containing block for anything still fixed.
      */}
      <div className="relative h-[620px] transform-gpu overflow-hidden rounded-xl border">
        <RouterProvider navigate={navigate}>
          <SidebarProvider className="h-full min-h-0">
            <AppSidebar
              spotlight
              tone={gradient ? tone : undefined}
              variant={variant}
              className="absolute h-full"
            >
              <SidebarHeader>
                <AppSidebarTeamSwitcher activeTeam={team}>
                  {TEAMS.map((item) => (
                    <AppSidebarTeam key={item.name} {...item} onAction={() => setTeam(item)} />
                  ))}
                </AppSidebarTeamSwitcher>
              </SidebarHeader>
              <SidebarContent>
                <AppSidebarSection title={t(($) => $.sidebar.platform)}>
                  <AppSidebarItem
                    title={t(($) => $.sidebar.home)}
                    href="/home"
                    icon={<HomeIcon />}
                    isActive
                  />
                  <AppSidebarItem
                    title={t(($) => $.sidebar.models)}
                    icon={<BotIcon />}
                    badge={{ label: t(($) => $.sidebar.new), variant: "outline" }}
                    isActive
                  >
                    <AppSidebarSubItem title="Genesis" href="/models/genesis" />
                    <AppSidebarSubItem
                      title="Explorer"
                      href="/models/explorer"
                      badge={{ label: t(($) => $.sidebar.beta), variant: "ghost" }}
                    />
                  </AppSidebarItem>
                  <AppSidebarItem
                    title={t(($) => $.sidebar.docs)}
                    icon={<BookOpenIcon />}
                    variant="dropdown"
                  >
                    <AppSidebarSubItem
                      title={t(($) => $.sidebar.introduction)}
                      href="/docs/intro"
                      badge={{ label: t(($) => $.sidebar.trial), variant: "primary" }}
                    />
                    <AppSidebarSubItem
                      title={t(($) => $.sidebar.changelog)}
                      href="/docs/changelog"
                      badge={{ label: t(($) => $.sidebar.pro), variant: "invert" }}
                    />
                  </AppSidebarItem>
                  <AppSidebarItem title={t(($) => $.sidebar.settings)} icon={<Settings2Icon />}>
                    <AppSidebarSubItem
                      title={t(($) => $.sidebar.general)}
                      href="/settings/general"
                    />
                    <AppSidebarSubItem
                      title={t(($) => $.sidebar.billing)}
                      href="/settings/billing"
                    />
                  </AppSidebarItem>
                </AppSidebarSection>
                <AppSidebarSection title={t(($) => $.sidebar.projects)}>
                  <AppSidebarItem
                    title={t(($) => $.sidebar.design)}
                    href="/projects/design"
                    icon={<FrameIcon />}
                    badge={{ label: t(($) => $.sidebar.trial), variant: "primary" }}
                  />
                  <AppSidebarItem
                    title={t(($) => $.sidebar.travel)}
                    href="/projects/travel"
                    icon={<MapIcon />}
                    badge={{ label: t(($) => $.sidebar.pro), variant: "invert" }}
                  />
                </AppSidebarSection>
              </SidebarContent>
              <SidebarFooter>
                <AppSidebarUser name="Ada Lovelace" email="ada@example.com">
                  <DropdownMenuItem href="/account">{t(($) => $.sidebar.account)}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem href="/logout">{t(($) => $.sidebar.logout)}</DropdownMenuItem>
                </AppSidebarUser>
              </SidebarFooter>
            </AppSidebar>
            <SidebarInset className="min-w-0">
              <header className="flex h-12 items-center gap-2 border-b px-4">
                <SidebarTrigger />
                <span className="text-sm text-muted-foreground">Acme Inc</span>
                <span className="text-sm text-muted-foreground">/</span>
                <span className="font-mono text-sm">{path}</span>
              </header>
              <div className="grid gap-4 overflow-auto p-4 sm:grid-cols-3">
                {[
                  { title: t(($) => $.sidebar.revenue), value: "R$ 45.231", delta: "+20.1%" },
                  { title: t(($) => $.sidebar.subscriptions), value: "2.350", delta: "+180" },
                  { title: t(($) => $.sidebar.active), value: "573", delta: "+12" },
                ].map((stat) => (
                  <Card key={stat.title}>
                    <CardHeader>
                      <CardDescription>{stat.title}</CardDescription>
                      <CardTitle className="text-2xl">{stat.value}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge variant="soft" tone="success">
                        {stat.delta}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
                <div className="h-56 rounded-xl bg-muted/50 sm:col-span-3" />
              </div>
            </SidebarInset>
          </SidebarProvider>
        </RouterProvider>
      </div>
    </div>
  );
}
