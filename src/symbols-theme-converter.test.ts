import { expect, test } from "bun:test";
import { createZedIconThemeFamily } from "./symbols-theme-converter";
import type { SymbolsTheme } from "./types/symbols-icon-theme";

function createSymbolsThemeFixture(): SymbolsTheme {
	return {
		iconDefinitions: {
			document: { iconPath: "./icons/files/document.svg" },
			code: { iconPath: "./icons/files/code.svg" },
			git: { iconPath: "./icons/files/git.svg" },
			folder: { iconPath: "./icons/folders/folder.svg" },
			open: { iconPath: "./icons/folders/folder-open.svg" },
		},
		file: "document",
		folder: "folder",
		fileNames: { "Cargo.toml": "code", ".gitignore": "git" },
		fileExtensions: { "d.ts": "code" },
		folderNames: { src: "folder" },
		folderNamesExpanded: { src: "open" },
	};
}

test("preserves IDs, mixed-case filenames, compound suffixes and default", () => {
	const zedTheme = createZedIconThemeFamily(createSymbolsThemeFixture(), "Maintainer").themes[0];
	if (!zedTheme) {
		throw new Error("Expected a dark theme");
	}
	expect(zedTheme.file_stems["Cargo.toml"]).toBe("code");
	expect(zedTheme.file_stems["cargo.toml"]).toBe("code");
	expect(zedTheme.file_stems[".gitignore"]).toBe("git");
	expect(zedTheme.file_icons.git?.path).toBe("./icons/files/git.svg");
	expect(zedTheme.file_suffixes["d.ts"]).toBe("code");
	expect(zedTheme.file_icons.default?.path).toBe("./icons/files/document.svg");
	expect(zedTheme.named_directory_icons.src?.expanded).toBe("./icons/folders/folder-open.svg");
});

test("light overrides inherit other mappings without altering dark icons", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.light = {
		iconDefinitions: { code: { iconPath: "./icons/files/code-light.svg" } },
	};
	const [darkTheme, lightTheme] = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes;
	expect(darkTheme?.file_icons.code?.path).toBe("./icons/files/code.svg");
	expect(lightTheme?.file_icons.code?.path).toBe("./icons/files/code-light.svg");
	expect(lightTheme?.file_stems["Cargo.toml"]).toBe("code");
});

test("maps language artwork to the names Zed can match", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.languageIds = { typescript: "code", makefile: "git" };
	symbolsTheme.light = { languageIds: { makefile: "code" } };
	const [darkTheme, lightTheme] = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes;
	expect(darkTheme?.file_suffixes.mts).toBe("code");
	expect(darkTheme?.file_suffixes.Makefile).toBe("git");
	expect(darkTheme?.file_suffixes.makefile).toBe("git");
	expect(lightTheme?.file_suffixes.mts).toBe("code");
	expect(lightTheme?.file_suffixes.Makefile).toBe("code");
	expect(darkTheme?.file_suffixes).not.toHaveProperty("pyi");
});

test("explicit upstream extensions win over language artwork", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.fileExtensions = { mts: "git" };
	symbolsTheme.languageIds = { typescript: "code" };
	const zedTheme = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes[0];
	expect(zedTheme?.file_suffixes.mts).toBe("git");
	expect(zedTheme?.file_suffixes.MTS).toBe("git");
	expect(zedTheme?.file_suffixes.cts).toBe("code");
});

test("rejects missing definitions and paths outside bundled icons", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.fileExtensions = { broken: "missing" };
	expect(() => createZedIconThemeFamily(symbolsTheme, "Maintainer")).toThrow(
		"Missing upstream icon definition",
	);
	symbolsTheme.fileExtensions = {};
	symbolsTheme.iconDefinitions.document = { iconPath: "../secret.svg" };
	expect(() => createZedIconThemeFamily(symbolsTheme, "Maintainer")).toThrow(
		"Unsupported icon path",
	);
});

test("expanded-only folder mappings use the default collapsed icon", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.folderNamesExpanded = { special: "open" };
	const zedTheme = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes[0];
	expect(zedTheme?.named_directory_icons.special).toEqual({
		collapsed: "./icons/folders/folder.svg",
		expanded: "./icons/folders/folder-open.svg",
	});
});

test("folders named like built-in object properties keep their own icons", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.folderNames = JSON.parse('{"constructor":"open","__proto__":"open"}');
	symbolsTheme.folderNamesExpanded = { valueOf: "open" };
	const zedTheme = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes[0];
	const folders = new Map(Object.entries(zedTheme?.named_directory_icons ?? {}));
	const folder = "./icons/folders/folder.svg";
	const open = "./icons/folders/folder-open.svg";
	expect(folders.get("constructor")).toEqual({ collapsed: open, expanded: open });
	expect(folders.get("__proto__")).toEqual({ collapsed: open, expanded: open });
	expect(folders.get("valueOf")).toEqual({ collapsed: folder, expanded: open });
});

test("case aliases preserve explicit mappings and special object keys", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.fileNames = JSON.parse(
		'{"README":"code","readme":"git","constructor":"code","__proto__":"git"}',
	);
	const zedTheme = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes[0];
	expect(zedTheme?.file_stems.README).toBe("code");
	expect(zedTheme?.file_stems.readme).toBe("git");
	const fileStemEntries = new Map(Object.entries(zedTheme?.file_stems ?? {}));
	expect(fileStemEntries.get("constructor")).toBe("code");
	expect(fileStemEntries.get("__proto__")).toBe("git");
});

test("rejects an upstream definition that collides with the fallback icon", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.iconDefinitions.default = { iconPath: "./icons/files/document.svg" };
	expect(() => createZedIconThemeFamily(symbolsTheme, "Maintainer")).toThrow(
		'Reserved icon ID "default"',
	);
});

test("accepts contained paths and rejects escapes outside the icon tree", () => {
	const symbolsTheme = createSymbolsThemeFixture();
	symbolsTheme.iconDefinitions.dotted = { iconPath: "./icons/files/my.icon+2.svg" };
	const zedTheme = createZedIconThemeFamily(symbolsTheme, "Maintainer").themes[0];
	expect(zedTheme?.file_icons.dotted?.path).toBe("./icons/files/my.icon+2.svg");
	symbolsTheme.iconDefinitions.dotted = { iconPath: "./icons/../secret.svg" };
	expect(() => createZedIconThemeFamily(symbolsTheme, "Maintainer")).toThrow(
		"Unsupported icon path",
	);
});
