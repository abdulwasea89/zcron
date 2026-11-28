import { SettingsView } from "@/components/settings/SettingsView";

/** Workspace and account settings as a full page, with the section rail on the left. */
export default function SettingsPage() {
  return (
    <div className="settings-page h-[calc(100dvh-48px)] py-2">
      <SettingsView />
    </div>
  );
}
