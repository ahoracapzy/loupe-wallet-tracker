import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/**
 * Save text to a file the user picks.
 * - In the installed desktop app: opens the system "Save as" window.
 * - In a normal browser (preview only): falls back to a regular download.
 * Returns false if the user cancelled.
 */
export async function saveTextFile(filename: string, content: string, mime: string): Promise<boolean> {
  if (inTauri) {
    const extension = filename.includes(".") ? filename.split(".").pop()! : "txt";
    const path = await save({
      defaultPath: filename,
      filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
    });
    if (!path) return false;
    await writeTextFile(path, content);
    return true;
  }
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
