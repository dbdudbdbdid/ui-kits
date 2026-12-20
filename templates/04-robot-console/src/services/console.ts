import type {
  Snapshot,
  PaletteAction,
  ThemePack,
  ViewAngle,
} from "./contracts";
import { armLocked, moving, workspaces } from "./manipulation";
export const packs: Record<
  ThemePack,
  { name: string; caption: string; mode: "dark" | "light" }
> = {
  obsidian: { name: "Obsidian", caption: "Titanium studio", mode: "dark" },
  atelier: { name: "Atelier", caption: "Ceramic lab", mode: "light" },
  instrument: { name: "Instrument", caption: "Flight deck", mode: "dark" },
};
export const packKeys = Object.keys(packs) as ThemePack[];
export const currentPack = (s: Snapshot) => s.ui.previewPack ?? s.pack;
export const angles: ViewAngle[] = ["Iso", "Front", "Side", "Top"];
export function shortcuts(
  e: Pick<
    KeyboardEvent,
    | "key"
    | "altKey"
    | "metaKey"
    | "ctrlKey"
    | "repeat"
    | "isComposing"
    | "shiftKey"
  >,
  editing: boolean,
  modal: boolean,
) {
  if (e.repeat || e.isComposing) return;
  if (e.key === "Escape") return "estop";
  if (modal || editing || e.altKey || e.shiftKey) return;
  if (e.ctrlKey || e.metaKey)
    return e.key.toLowerCase() === "k" ? "commands" : undefined;
  if (e.key.toLowerCase() === "f") return "showcase";
}
export function palette(s: Snapshot, hardware: readonly string[]) {
  const choices: PaletteAction[] = [];
  for (const value of workspaces(s.capabilities))
    choices.push({
      group: "Workspace",
      label: value,
      command: { type: "workspace", value },
    });
  for (const value of packKeys)
    choices.push({
      group: "Theme",
      label: packs[value].name,
      command: { type: "pack", value },
    });
  const arm = s.arms.find((a) => a.id === s.selected);
  if (arm) {
    const locked = armLocked(s) || s.estop.latched || s.connection !== "Online";
    for (const [op, name] of [
      ["home", "Home"],
      ["stow", "Stow"],
      ["clear-fault", "Clear Fault"],
    ] as const) {
      choices.push({
        group: s.capabilities.arms.find((a) => a.id === arm.id)!.label,
        label: name,
        disabled:
          locked ||
          (op === "clear-fault"
            ? !arm.fault
            : !arm.enabled || moving(arm) || !!arm.fault),
        command: { type: "arm", id: arm.id, op },
      });
    }
  }
  choices.push({
    group: "Presentation",
    label: s.ui.showcase ? "Exit Showcase" : "Enter Showcase",
    command: { type: "showcase" },
  });
  for (const value of angles)
    choices.push({
      group: "3D view",
      label: value,
      command: { type: "view", value },
    });
  choices.push({
    group: "3D view",
    label: (s.ui.orbit ? "Stop" : "Start") + " Auto-Orbit",
    command: { type: "orbit" },
  });
  if (s.protocol === "Mock")
    for (const value of hardware)
      choices.push({
        group: "Mock hardware",
        label: value,
        command: { type: "preset", value },
        disabled: s.hardware === value,
      });
  return choices;
}
