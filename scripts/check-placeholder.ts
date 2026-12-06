import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const sourceRoot = resolve(process.cwd(), "src");
const sourceExtensions = /\.(?:[cm]?[jt]sx?)$/i;
const placeholderPattern = /\b(?:TODO|FIXME)\b|not\s+implemented/gi;

async function findSourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        return findSourceFiles(path);
      }

      return sourceExtensions.test(entry.name) ? [path] : [];
    }),
  );

  return nested.flat();
}

async function main(): Promise<void> {
  const files = await findSourceFiles(sourceRoot);
  const findings: string[] = [];

  for (const file of files) {
    const contents = await readFile(file, "utf8");
    const lines = contents.split(/\r?\n/);

    lines.forEach((line, index) => {
      for (const match of line.matchAll(placeholderPattern)) {
        findings.push(
          `${file}:${index + 1}: ditemukan placeholder "${match[0]}"`,
        );
      }
    });
  }

  if (findings.length > 0) {
    console.error(findings.join("\n"));
    process.exitCode = 1;
    return;
  }

  console.log(`Tidak ada placeholder pada ${files.length} file sumber.`);
}

void main();
