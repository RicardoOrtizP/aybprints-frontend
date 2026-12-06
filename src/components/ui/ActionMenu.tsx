import {
  Description,
  Dropdown,
  Header,
  Kbd,
  Label,
  Separator,
} from "@heroui/react";
import { Divide, type LucideIcon } from "lucide-react";
import { Fragment, type ComponentProps, type Key, type ReactNode } from "react";

// ActionMenuItem - una opcion del menú lo que se ve + lo que hace
export interface ActionMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
  shortcut?: string;
  danger?: boolean;
  isDisabled?: boolean;
  onSelect: () => void;
}

export interface ActionMenuSection {
  header?: string;
  items: ActionMenuItem[];
}

export interface ActionMenuProps {
  trigger: ReactNode;
  sections?: ActionMenuSection[];
  placement?: ComponentProps<typeof Dropdown.Popover>["placement"];
  menuAriaLabel?: string;
  onAction?: (id: string) => void;
}

export function ActionMenu({
  trigger,
  sections,
  placement = "bottom end",
  menuAriaLabel = "Menú de acciones",
  onAction,
}: ActionMenuProps) {
  const allItems = sections?.flatMap((section) => section.items);

  const handleAction = (key: Key) => {
    const item = allItems?.find((option) => option.id === key);
    if (!item) return;
    item.onSelect();
    onAction?.(item.id);
  };

  return (
    <Dropdown>
      {trigger}
      <Dropdown.Popover placement={placement}>
        <Dropdown.Menu onAction={handleAction} aria-label={menuAriaLabel}>
          {sections?.map((section, index) => (
            <Fragment key={section.header ?? `section-${index}`}>
              <Dropdown.Section key={section.header ?? `section-${index}`}>
                {section.header && <Header>{section.header}</Header>}
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Dropdown.Item
                      key={item.id}
                      id={item.id}
                      textValue={item.label}
                      variant={item.danger ? "danger" : "default"}
                      isDisabled={item.isDisabled}
                    >
                      {Icon && (
                        <div className="flex h-8 items-start justify-center pt-px">
                          <Icon
                            className={`size-4 shrink-0 ${item.danger ? "text-danger" : "text-muted"}`}
                          />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <Label>{item.label}</Label>
                        {item.description && (
                          <Description>{item.description}</Description>
                        )}
                      </div>
                      {item.shortcut && (
                        <Kbd
                          className="ms-auto"
                          slot="keyboard"
                          variant="light"
                        >
                          <Kbd.Content>{item.shortcut}</Kbd.Content>
                        </Kbd>
                      )}
                    </Dropdown.Item>
                  );
                })}
              </Dropdown.Section>
              {index < sections.length - 1 && <Separator />}
            </Fragment>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
