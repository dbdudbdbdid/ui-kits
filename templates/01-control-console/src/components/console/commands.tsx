import { Activity, Cable, Settings2, Terminal } from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "@/components/ui/command";
import { chooseTheme, packs } from "./transitions";
import { adapter } from "@/services/adapter";
import type { ConsoleUI, ConsoleAction } from "@/services/contracts";
const dispatch = (action: ConsoleAction) => {
  void adapter.dispatch(action);
};
export function ConsoleCommands({ ui }: { ui: ConsoleUI }) {
  return (
    <CommandDialog
      open={ui.commandOpen}
      onOpenChange={(value) =>
        dispatch({ type: "toggle", key: "commandOpen", value })
      }
      title="Console actions"
      description="Find a session action or navigate the console."
    >
      <Command>
        <CommandInput placeholder="Search actions…" />
        <CommandList>
          <CommandEmpty>No matching actions.</CommandEmpty>
          <CommandGroup heading="Workspace">
            {[
              {
                label: "Acquisition monitor",
                icon: Activity,
                action: { type: "view", value: "monitor" },
              },
              {
                label: "Connection settings",
                icon: Settings2,
                action: { type: "view", value: "settings" },
              },
              {
                label: "Toggle event terminal",
                icon: Terminal,
                action: { type: "toggle", key: "terminalOpen" },
              },
            ].map((item) => (
              <CommandItem
                key={item.label}
                onSelect={() => {
                  dispatch(item.action as ConsoleAction);
                  dispatch({
                    type: "toggle",
                    key: "commandOpen",
                    value: false,
                  });
                }}
              >
                <item.icon />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Theme">
            {packs.map(({ value, label, icon: Icon }) => (
              <CommandItem
                key={value}
                onSelect={() => {
                  dispatch({
                    type: "toggle",
                    key: "commandOpen",
                    value: false,
                  });
                  chooseTheme(value);
                }}
              >
                <Icon />
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Session">
            <CommandItem
              onSelect={() => {
                dispatch({ type: "command", value: "connect" });
                dispatch({
                  type: "toggle",
                  key: "commandOpen",
                  value: false,
                });
              }}
            >
              <Cable />
              Reconnect target<CommandShortcut>↵</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
