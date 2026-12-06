import { Avatar, Dropdown, Label } from "@heroui/react";
import { ArrowRightFromLine, Settings } from "lucide-react";

interface UserMenuProps {
  userName: string;
  userEmail: string;
  avatarUrl?: string;
  onLogout: () => void;
  onNavigate: (path: string) => void;
}

export function UserMenu({
  userName,
  userEmail,
  avatarUrl,
  onLogout,
  onNavigate,
}: UserMenuProps) {
  const onMenuAction = (key: React.Key) => {
    if (key === "logout") {
      onLogout();
      return;
    }
    if (key === "profile") onNavigate("/profile");
    // if (key === "settings") onNavigate("/settings");
  };

  return (
    <Dropdown>
      <Dropdown.Trigger className="rounded-full">
        <Avatar>
          <Avatar.Image alt={userName} src={avatarUrl} />
          <Avatar.Fallback delayMs={600}>{userName.charAt(0)}</Avatar.Fallback>
        </Avatar>
      </Dropdown.Trigger>
      <Dropdown.Popover>
        <div className="px-3 pt-3 pb-1">
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              <Avatar.Image alt={userName} src={avatarUrl} />
              <Avatar.Fallback delayMs={600}>
                {userName.charAt(0)}
              </Avatar.Fallback>
            </Avatar>

            <div className="flex flex-col gap-0">
              <p className="text-sm leading-5 font-medium">{userName}</p>
              <p className="text-xs leading-none text-muted">{userEmail}</p>
            </div>
          </div>
        </div>
        <Dropdown.Menu onAction={onMenuAction}>
          <Dropdown.Item id="profile" textValue="Profile">
            <Label>Perfil</Label>
          </Dropdown.Item>
          {/* <Dropdown.Item id="settings" textValue="Settings">
            <div className="flex w-full items-center justify-between gap-2">
              <Label>Settings</Label>
              <Settings className="size-3.5 text-muted" />
            </div>
          </Dropdown.Item> */}
          <Dropdown.Item id="logout" textValue="Logout" variant="danger">
            <div className="flex w-full items-center justify-between gap-2">
              <Label>Cerrar sesión</Label>
              <ArrowRightFromLine className="size-3.5 text-danger" />
            </div>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
