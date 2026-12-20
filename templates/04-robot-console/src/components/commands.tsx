import { defaultFilter } from "cmdk";
import {
  Command,
  CommandInput,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "./ui/command";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { adapter, dispatch } from "@/services/adapter";
import { palette } from "@/services/console";
import type { Snapshot } from "@/services/contracts";
import { showcase } from "./console-actions";

export default function Commands({ s }: { s: Snapshot }) {
  const entries = palette(s, adapter.hardware);
  return (
    <Dialog
      open={s.ui.commands}
      onOpenChange={(value) => dispatch({ type: "commands", value })}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[85svh] overflow-hidden p-0 sm:max-w-md"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          document
            .querySelector<HTMLElement>(
              s.ui.showcase
                ? '[aria-label="Exit Showcase"]'
                : '[aria-label^="Command menu"]',
            )
            ?.focus();
        }}
      >
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <DialogDescription className="sr-only">
          Find an action. Use arrow keys and Enter to run.
        </DialogDescription>
        <Command
          label="Console commands"
          loop
          filter={(value, search, keywords) => {
            const q = search.trim().toLowerCase();
            if (!q) return 1;
            if (entries.some((e) => e.label.toLowerCase() === q))
              return value.toLowerCase() === q ? 1 : 0;
            return defaultFilter(value, search, keywords);
          }}
        >
          <CommandInput
            placeholder="Search commands…"
            aria-label="Search commands"
          />
          <CommandList className="max-h-[min(55svh,410px)]">
            <CommandEmpty>No matching commands</CommandEmpty>
            {Array.from(new Set(entries.map((e) => e.group))).map((group) => (
              <CommandGroup key={group} heading={group}>
                {entries
                  .filter((e) => e.group === group)
                  .map(({ label, command, disabled }) => (
                    <CommandItem
                      key={label}
                      value={label}
                      keywords={[group]}
                      disabled={disabled}
                      onSelect={() => {
                        if (disabled) return;
                        dispatch({ type: "commands", value: false });
                        if (command.type === "showcase") showcase();
                        else dispatch(command);
                      }}
                    >
                      {label}
                      <CommandShortcut>
                        {command.type === "showcase"
                          ? "F"
                          : disabled
                            ? "Unavailable"
                            : ""}
                      </CommandShortcut>
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
