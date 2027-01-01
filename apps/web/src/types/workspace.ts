export type Role = "radiologist" | "physician" | "hod" | "it";

export type IconName =
  | "camera"
  | "chat"
  | "volume"
  | "hand"
  | "reaction"
  | "activity"
  | "alert"
  | "arrow"
  | "bell"
  | "brain"
  | "calendar"
  | "check"
  | "chevron"
  | "clock"
  | "database"
  | "download"
  | "edit"
  | "file"
  | "grid"
  | "layers"
  | "lock"
  | "logout"
  | "menu"
  | "mic"
  | "monitor"
  | "more"
  | "pause"
  | "people"
  | "play"
  | "plus"
  | "refresh"
  | "search"
  | "server"
  | "settings"
  | "shield"
  | "sliders"
  | "user"
  | "x";

export type SubPage = {
  eyebrow: string;
  title: string;
  description: string;
  action: string;
  actionIcon?: IconName;
  columns: string[];
  rows: string[][];
};

export type RoleProfile = {
  label: string;
  short: string;
  title: string;
  initials: string;
};
