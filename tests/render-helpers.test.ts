import assert from "node:assert/strict";
import test from "node:test";
import { initTheme } from "@earendil-works/pi-coding-agent";
import { Markdown, visibleWidth } from "@earendil-works/pi-tui";
import { DEFAULT_ASK_CONFIG } from "../src/config/defaults.ts";
import {
	renderEditorBlock,
	renderFooterText,
	renderPreviewPaneContent,
} from "../src/ui/render-helpers.ts";

const ABC_PATTERN = /abc/;
const BORDER_PATTERN = /┌|└/;
const TYPE_YOUR_PATTERN = /Type your/;
const SELECTED_BG_PATTERN = /\{selectedBg\}/;

function mockTheme() {
	return {
		fg(color: string, text: string) {
			return `<${color}>${text}</${color}>`;
		},
		bg(color: string, text: string) {
			return `{${color}}${text}{/${color}}`;
		},
	};
}

test("preview pane renders Markdown tables and keeps the box within its width", () => {
	initTheme(undefined, false);
	const theme = { fg: (_color: string, text: string) => text } as never;
	const lines = renderPreviewPaneContent(
		{
			label: "Release plan",
			preview:
				"## Staged rollout\n\n| Stage | Traffic |\n| --- | --- |\n| Initial | 5% |",
		},
		theme,
		40
	);

	assert(lines.some((line) => line.includes("Staged rollout")));
	assert(lines.some((line) => line.includes("Initial") && line.includes("5%")));
	assert(lines.every((line) => visibleWidth(line) === 40));
	assert(
		lines.every((line) => !(line.includes("##") || line.includes("| --- |")))
	);
});

test("preview reuses Markdown only for unchanged option, width and theme", (t) => {
	initTheme("dark", false);
	const render = t.mock.method(Markdown.prototype, "render");
	const option = { label: "选择", preview: "## 中文预览" };
	const theme = { ...mockTheme(), colors: {} };
	const draw = (width = 40) =>
		renderPreviewPaneContent(option, theme as never, width);
	const first = draw();
	assert.deepEqual(draw(), first);
	assert.equal(render.mock.callCount(), 1);
	assert.notDeepEqual(draw(28), first);
	option.preview = "## Changed";
	assert(draw(28).some((line) => line.includes("Changed")));
	assert.equal(render.mock.callCount(), 3);
	initTheme("light", false);
	theme.colors = {};
	const light = draw(28);
	assert.equal(render.mock.callCount(), 4);
	assert.deepEqual(
		light,
		renderPreviewPaneContent({ ...option }, theme as never, 28)
	);
	assert.equal(render.mock.callCount(), 5);
});

test("renderEditorBlock strips editor borders", () => {
	const lines: string[] = [];
	renderEditorBlock({
		lines,
		editorLines: ["┌──┐", "abc", "└──┘"],
		width: 40,
		theme: mockTheme() as never,
		indent: "   ",
		availableWidth: 40,
	});

	assert.equal(lines.length, 1);
	assert.match(lines[0], ABC_PATTERN);
	assert.match(lines[0], SELECTED_BG_PATTERN);
	assert.doesNotMatch(lines[0], BORDER_PATTERN);
});

test("renderEditorBlock shows a muted placeholder when empty", () => {
	const lines: string[] = [];
	renderEditorBlock({
		lines,
		editorLines: ["┌──┐", "  ", "└──┘"],
		width: 40,
		theme: mockTheme() as never,
		indent: "   ",
		availableWidth: 40,
		placeholder: "Type your",
		isEmpty: true,
	});

	assert.equal(lines.length, 1);
	assert.match(lines[0], TYPE_YOUR_PATTERN);
	assert.match(lines[0], SELECTED_BG_PATTERN);
	assert.doesNotMatch(lines[0], BORDER_PATTERN);
});

test("renderEditorBlock reapplies background after editor reset sequences", () => {
	const lines: string[] = [];
	renderEditorBlock({
		lines,
		editorLines: ["┌──┐", "abc\x1b[7m \x1b[0m", "└──┘"],
		width: 40,
		theme: mockTheme() as never,
		indent: "   ",
		availableWidth: 40,
	});

	assert.equal(lines.length, 1);
	assert.match(lines[0], SELECTED_BG_PATTERN);
	assert(lines[0].includes("\x1b[0m{selectedBg}"));
});

test("editing footers do not advertise tab navigation", () => {
	assert.equal(
		renderFooterText(DEFAULT_ASK_CONFIG, "input"),
		" Enter submit · Esc close · Alt+A hide · ? settings"
	);
	assert.equal(
		renderFooterText(DEFAULT_ASK_CONFIG, "note"),
		" Enter save · Esc close · Alt+A hide · ? settings"
	);
});

test("editing footers use configured key labels", () => {
	const config = {
		...DEFAULT_ASK_CONFIG,
		keymaps: {
			...DEFAULT_ASK_CONFIG.keymaps,
			noteEditor: {
				...DEFAULT_ASK_CONFIG.keymaps.noteEditor,
				save: ["ctrl+k"],
				close: ["q"],
			},
		},
	};

	assert.equal(
		renderFooterText(config, "note"),
		" Ctrl+K save · Q close · Alt+A hide · ? settings"
	);
});
