import { readdir, writeFile } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import ts from "typescript";

type ExportRow = {
  name: string;
  kind: string;
  file: string;
};

const sourceRoot = resolve(process.cwd(), "src");
const outputPath = resolve(process.cwd(), ".agents/map.md");

async function findTypeScriptFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        return findTypeScriptFiles(path);
      }

      return /\.(?:ts|tsx|mts|cts)$/.test(entry.name) ? [path] : [];
    }),
  );

  return nested.flat();
}

function exportKind(symbol: ts.Symbol, checker: ts.TypeChecker): string {
  const resolved =
    symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol;
  const declaration = resolved.valueDeclaration ?? resolved.declarations?.[0];

  if (!declaration) {
    return "export";
  }

  if (ts.isFunctionDeclaration(declaration)) return "function";
  if (ts.isClassDeclaration(declaration)) return "class";
  if (ts.isInterfaceDeclaration(declaration)) return "interface";
  if (ts.isTypeAliasDeclaration(declaration)) return "type";
  if (ts.isEnumDeclaration(declaration)) return "enum";
  if (ts.isVariableDeclaration(declaration)) return "variable";
  if (ts.isModuleDeclaration(declaration)) return "namespace";

  return "export";
}

async function main(): Promise<void> {
  const files = await findTypeScriptFiles(sourceRoot);
  const program = ts.createProgram(files, {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    strict: true,
  });
  const checker = program.getTypeChecker();
  const rows: ExportRow[] = [];

  for (const file of files) {
    const sourceFile = program.getSourceFile(file);
    const moduleSymbol = sourceFile && checker.getSymbolAtLocation(sourceFile);
    if (!moduleSymbol) continue;

    for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
      rows.push({
        name: symbol.getName(),
        kind: exportKind(symbol, checker),
        file: relative(process.cwd(), file).split(sep).join("/"),
      });
    }
  }

  rows.sort(
    (left, right) =>
      left.file.localeCompare(right.file) ||
      left.name.localeCompare(right.name),
  );

  const contents = [
    "# Peta Ekspor `src/`",
    "",
    "Dibuat oleh `pnpm map`. Perbarui dengan menjalankan perintah itu setelah perubahan ekspor.",
    "",
    "| Nama | Tipe | File |",
    "|---|---|---|",
    ...rows.map(
      ({ name, kind, file }) => `| \`${name}\` | ${kind} | \`${file}\` |`,
    ),
    "",
  ].join("\n");

  await writeFile(outputPath, contents, "utf8");
  console.log(`Memetakan ${rows.length} ekspor dari ${files.length} file.`);
}

void main();
