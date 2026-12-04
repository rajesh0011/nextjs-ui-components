export type CommandCategory =
  | "Recent"
  | "Navigation"
  | "Workspace Actions"
  | "Developer Tools";

export interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<CommandCategory, "Recent">;
  keywords: string[];
  shortcut?: string[];
  href?: string;
  actionType: "navigate" | "copy-url" | "scroll-top" | "open-sitemap" | "demo";
}

export interface FuzzyMatchResult {
  matched: boolean;
  score: number;
  indices: number[];
}

export interface RankedCommand {
  item: CommandItem;
  score: number;
  titleIndices: number[];
  isRecent: boolean;
}
