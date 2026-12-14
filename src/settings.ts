import {
  App,
  Notice,
  PluginSettingTab,
  Setting,
  requireApiVersion,
  type SettingDefinitionItem,
} from "obsidian";
import { VideoMarkApiClient, normalizeBaseUrl } from "./api";
import { DEFAULT_API_URL } from "./types";
import type VideoMarkPlugin from "./main";

const AUTO_SYNC_OPTIONS: Record<string, string> = {
  "0": "Manual only",
  "5": "Every 5 minutes",
  "15": "Every 15 minutes",
  "30": "Every 30 minutes",
  "60": "Every 60 minutes",
};

export class VideoMarkSettingTab extends PluginSettingTab {
  private readonly plugin: VideoMarkPlugin;
  private legacyLastSyncEl: HTMLElement | null = null;
  private legacySummaryEl: HTMLElement | null = null;

  constructor(app: App, plugin: VideoMarkPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    const lastSyncText = this.plugin.state.lastSyncedAt ?? "Never";
    const summaryText = this.plugin.state.lastSyncSummary ?? "No sync run yet";

    return [
      {
        type: "group",
        heading: "Connection",
        items: [
          {
            id: "token",
            name: "Sync token",
            desc: "Paste your 90-day sync token from VideoMark Telegram Mini App → Settings → Obsidian Sync.",
            aliases: ["token", "api key", "auth"],
            render: (setting) => {
              this.attachTokenControls(setting);
            },
          },
          {
            name: "Server URL",
            desc: "Keep the default unless you self-host VideoMark.",
            control: {
              type: "text",
              key: "apiUrl",
              placeholder: DEFAULT_API_URL,
              defaultValue: DEFAULT_API_URL,
            },
          },
        ],
      },
      {
        type: "group",
        heading: "Vault layout & sync",
        items: [
          {
            name: "Root folder",
            desc: "Vault folder where synced VideoMark notes are stored.",
            control: {
              type: "text",
              key: "rootFolder",
              placeholder: "VideoMark",
              defaultValue: "VideoMark",
            },
          },
          {
            name: "Organize into subfolders",
            desc: "Group notes under VideoMark/<folder_name>/<note_title>.md. Disable for a flat folder.",
            control: {
              type: "toggle",
              key: "organizeByFolder",
              defaultValue: true,
            },
          },
          {
            name: "Two-way sync",
            desc: "Push edits to title, folder, tags, and note body back to VideoMark. Source video links, platform, language, and created timestamps stay protected. On conflicts, the Mini App version wins and your local draft is saved as a conflict copy.",
            control: {
              type: "toggle",
              key: "twoWaySync",
              defaultValue: true,
            },
          },
          {
            name: "Auto-sync interval",
            desc: "Automatically sync notes in the background.",
            control: {
              type: "dropdown",
              key: "autoSyncIntervalMinutes",
              options: AUTO_SYNC_OPTIONS,
              defaultValue: "0",
            },
          },
          {
            name: "Sync on startup",
            desc: "Run an incremental sync shortly after opening the vault.",
            control: {
              type: "toggle",
              key: "syncOnStartup",
              defaultValue: false,
            },
          },
        ],
      },
      {
        type: "group",
        heading: "Actions",
        items: [
          {
            id: "sync-now",
            name: "Sync now",
            desc: "Run an incremental two-way sync immediately.",
            render: (setting) => {
              setting.addButton((btn) =>
                btn
                  .setCta()
                  .setButtonText("Sync now")
                  .onClick(async () => {
                    btn.setDisabled(true);
                    try {
                      await this.plugin.syncNow(false);
                      if (requireApiVersion("1.13.0")) {
                        this.update();
                      }
                    } finally {
                      btn.setDisabled(false);
                    }
                  })
              );
            },
          },
          {
            id: "full-resync",
            name: "Force full re-sync",
            desc: "Re-fetch all VideoMark notes and restore any missing vault files.",
            render: (setting) => {
              setting.addButton((btn) =>
                btn.setButtonText("Full re-sync").onClick(async () => {
                  btn.setDisabled(true);
                  try {
                    await this.plugin.syncNow(true);
                    if (requireApiVersion("1.13.0")) {
                      this.update();
                    }
                  } finally {
                    btn.setDisabled(false);
                  }
                })
              );
            },
          },
          {
            id: "sync-status",
            name: "Last sync status",
            desc: `Last synced: ${lastSyncText} · Result: ${summaryText}`,
            searchable: false,
          },
        ],
      },
    ];
  }

  getControlValue(key: string): unknown {
    switch (key) {
      case "apiUrl":
        return this.plugin.settings.apiUrl;
      case "rootFolder":
        return this.plugin.settings.rootFolder;
      case "organizeByFolder":
        return this.plugin.settings.organizeByFolder;
      case "twoWaySync":
        return this.plugin.settings.twoWaySync;
      case "autoSyncIntervalMinutes":
        return String(this.plugin.settings.autoSyncIntervalMinutes);
      case "syncOnStartup":
        return this.plugin.settings.syncOnStartup;
      default:
        return undefined;
    }
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    switch (key) {
      case "apiUrl":
        this.plugin.settings.apiUrl =
          normalizeBaseUrl(typeof value === "string" ? value : "") || DEFAULT_API_URL;
        break;
      case "rootFolder":
        this.plugin.settings.rootFolder =
          (typeof value === "string" ? value.trim() : "") || "VideoMark";
        break;
      case "organizeByFolder":
        this.plugin.settings.organizeByFolder = Boolean(value);
        break;
      case "twoWaySync":
        this.plugin.settings.twoWaySync = Boolean(value);
        break;
      case "autoSyncIntervalMinutes":
        this.plugin.settings.autoSyncIntervalMinutes = Number(value) || 0;
        this.plugin.restartAutoSync();
        break;
      case "syncOnStartup":
        this.plugin.settings.syncOnStartup = Boolean(value);
        break;
      default:
        return;
    }
    await this.plugin.savePluginData();
  }

  // Fallback renderer for Obsidian versions older than 1.13.0.
  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("Connection").setHeading();

    const tokenSetting = new Setting(containerEl)
      .setName("Sync token")
      .setDesc(
        "Paste your 90-day sync token from VideoMark Telegram Mini App → Settings → Obsidian Sync."
      );
    this.attachTokenControls(tokenSetting);

    new Setting(containerEl)
      .setName("Server URL")
      .setDesc("Keep the default unless you self-host VideoMark.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_API_URL)
          .setValue(this.plugin.settings.apiUrl)
          .onChange(async (value) => {
            await this.setControlValue("apiUrl", value);
          })
      );

    new Setting(containerEl).setName("Vault layout & sync").setHeading();

    new Setting(containerEl)
      .setName("Root folder")
      .setDesc("Vault folder where synced VideoMark notes are stored.")
      .addText((text) =>
        text
          .setPlaceholder("VideoMark")
          .setValue(this.plugin.settings.rootFolder)
          .onChange(async (value) => {
            await this.setControlValue("rootFolder", value);
          })
      );

    new Setting(containerEl)
      .setName("Organize into subfolders")
      .setDesc("Group notes under VideoMark/<folder_name>/<note_title>.md. Disable for a flat folder.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.organizeByFolder).onChange(async (value) => {
          await this.setControlValue("organizeByFolder", value);
        })
      );

    new Setting(containerEl)
      .setName("Two-way sync")
      .setDesc(
        "Push edits to title, folder, tags, and note body back to VideoMark. Source video links, platform, language, and created timestamps stay protected. On conflicts, the Mini App version wins and your local draft is saved as a conflict copy."
      )
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.twoWaySync).onChange(async (value) => {
          await this.setControlValue("twoWaySync", value);
        })
      );

    new Setting(containerEl)
      .setName("Auto-sync interval")
      .setDesc("Automatically sync notes in the background.")
      .addDropdown((dropdown) =>
        dropdown
          .addOptions(AUTO_SYNC_OPTIONS)
          .setValue(String(this.plugin.settings.autoSyncIntervalMinutes))
          .onChange(async (value) => {
            await this.setControlValue("autoSyncIntervalMinutes", value);
          })
      );

    new Setting(containerEl)
      .setName("Sync on startup")
      .setDesc("Run an incremental sync shortly after opening the vault.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.syncOnStartup).onChange(async (value) => {
          await this.setControlValue("syncOnStartup", value);
        })
      );

    new Setting(containerEl).setName("Actions").setHeading();

    new Setting(containerEl)
      .setName("Sync now")
      .setDesc("Run an incremental two-way sync immediately.")
      .addButton((btn) =>
        btn
          .setCta()
          .setButtonText("Sync now")
          .onClick(async () => {
            btn.setDisabled(true);
            try {
              await this.plugin.syncNow(false);
              this.refreshLegacyStatusBox();
            } finally {
              btn.setDisabled(false);
            }
          })
      );

    new Setting(containerEl)
      .setName("Force full re-sync")
      .setDesc("Re-fetch all VideoMark notes and restore any missing vault files.")
      .addButton((btn) =>
        btn.setButtonText("Full re-sync").onClick(async () => {
          btn.setDisabled(true);
          try {
            await this.plugin.syncNow(true);
            this.refreshLegacyStatusBox();
          } finally {
            btn.setDisabled(false);
          }
        })
      );

    const statusBox = containerEl.createDiv({ cls: "videomark-status-box" });
    this.legacyLastSyncEl = statusBox.createDiv();
    this.legacySummaryEl = statusBox.createDiv();
    this.refreshLegacyStatusBox();
  }

  private attachTokenControls(setting: Setting): void {
    setting
      .addText((text) => {
        text.inputEl.type = "password";
        text.inputEl.autocomplete = "off";
        text
          .setPlaceholder("Paste sync token")
          .setValue(this.plugin.settings.token)
          .onChange(async (value) => {
            this.plugin.settings.token = value.trim();
            await this.plugin.savePluginData();
          });
      })
      .addButton((btn) =>
        btn.setButtonText("Test").onClick(async () => {
          btn.setDisabled(true);
          try {
            const client = new VideoMarkApiClient(
              this.plugin.settings.apiUrl,
              this.plugin.settings.token
            );
            const { count } = await client.testConnection();
            new Notice(`VideoMark connected (${count} note${count === 1 ? "" : "s"} available).`);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            new Notice(`Connection failed: ${msg}`);
          } finally {
            btn.setDisabled(false);
          }
        })
      );
  }

  private refreshLegacyStatusBox(): void {
    if (this.legacyLastSyncEl) {
      this.legacyLastSyncEl.setText(`Last synced: ${this.plugin.state.lastSyncedAt ?? "Never"}`);
    }
    if (this.legacySummaryEl) {
      this.legacySummaryEl.setText(`Result: ${this.plugin.state.lastSyncSummary ?? "No sync run yet"}`);
    }
  }
}
