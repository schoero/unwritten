import { describe, expect, it } from "vitest";

import { escapeMarkdown } from "unwritten:renderer/markup/markdown/utils/escape";
import { scope } from "unwritten:tests:utils/scope";
import { md } from "unwritten:utils/template";


scope("Renderer", "Render abstraction", () => {
  describe("escapeMarkdown", () => {

    it("should escape '[' and ']'", () => {
      const testString = md`
        [ and ] should be escaped
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        \\[ and \\] should be escaped
      `);
    });

    it("should not escape links", () => {
      const testString = md`
        links should [not be escaped](https://example.com)
      `;
      expect(escapeMarkdown(testString)).toBe(testString);
    });

    it("should not escape checkboxes", () => {
      const testString = md`
        [ ] and [x] should not be escaped
      `;
      expect(escapeMarkdown(testString)).toBe(testString);
    });

    it("should not escape inline code blocks", () => {
      const testString = md`
        should escape [ and ] in normal text but \`should not escape [ and ] in code blocks\`
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        should escape \\[ and \\] in normal text but \`should not escape [ and ] in code blocks\`
      `);
    });

    it("should keep text after the last inline code block", () => {
      const testString = md`
        uses \`code\` and [ more ] text
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        uses \`code\` and \\[ more \\] text
      `);
    });

    it("should keep text between and after multiple inline code blocks", () => {
      const testString = md`
        \`a\` then \`b\` then tail
      `;
      expect(escapeMarkdown(testString)).toBe(testString);
    });

    it("should not escape inside inline code blocks with multiple backticks", () => {
      const testString = md`
        \`\`code with \` and [ and ]\`\` and [ and ] after
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        \`\`code with \` and [ and ]\`\` and \\[ and \\] after
      `);
    });

    it("should not escape links whose label is an inline code block", () => {
      const testString = md`
        see [\`Foo\`](https://example.com) and [ more ]
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        see [\`Foo\`](https://example.com) and \\[ more \\]
      `);
    });

    it("should only close inline code blocks on a backtick run of the same length", () => {
      const testString = md`
        Use \`\`a\`\`\` then [ a ] and \`y\`
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        Use \`\`a\`\`\` then \\[ a \\] and \`y\`
      `);
    });

    it("should not continue inline code blocks across empty lines", () => {
      const testString = md`
        unclosed \` [ a ]

        then [ b ] and \`
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        unclosed \` \\[ a \\]

        then \\[ b \\] and \`
      `);
    });

    it("should only close code fences on a fence at least as long as the opening fence", () => {
      const testString = md`
        \`\`\`\`ts
        \`\`\`
        inside [ and ] should not be escaped
        \`\`\`\`
        outside [ and ] should be escaped
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        \`\`\`\`ts
        \`\`\`
        inside [ and ] should not be escaped
        \`\`\`\`
        outside \\[ and \\] should be escaped
      `);
    });

    it("should keep all lines after a code fence", () => {
      const testString = md`
        before
        \`\`\`ts
        const a = 1;
        \`\`\`
        after line one
        after line two with \`code\` and more text
      `;
      expect(escapeMarkdown(testString)).toBe(testString);
    });

    it("should escape inside markdown code fences", () => {
      const testString = md`
        \`\`\`md
        inside markdown code fences [ and ] should be escaped
        \`\`\`
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        \`\`\`md
        inside markdown code fences \\[ and \\] should be escaped
        \`\`\`
      `);
    });

    it("should not escape inside code fences", () => {
      const testString = md`
        outside [ and ] should be escaped
        \`\`\`
        inside anonymous code fences [ and ] should not be escaped
        \`\`\`
        outside [ and ] should be escaped
        \`\`\`ts
        inside named code fences [ and ] should not be escaped
        \`\`\`
        outside [ and ] should be escaped
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        outside \\[ and \\] should be escaped
        \`\`\`
        inside anonymous code fences [ and ] should not be escaped
        \`\`\`
        outside \\[ and \\] should be escaped
        \`\`\`ts
        inside named code fences [ and ] should not be escaped
        \`\`\`
        outside \\[ and \\] should be escaped
      `);
    });

    it("should not be possible to double escape", () => {
      const testString = md`
        should escape [ and ] only once, even if escaped twice
      `;
      expect(escapeMarkdown(escapeMarkdown(testString))).toBe(md`
        should escape \\[ and \\] only once, even if escaped twice
      `);
    });

    it("should also work when no previous and trailing text is available", () => {
      const testString = md`
        \`\`\`ts
        inside named code fences [ and ] should not be escaped
        \`\`\`
      `;
      expect(escapeMarkdown(escapeMarkdown(testString))).toBe(md`
        \`\`\`ts
        inside named code fences [ and ] should not be escaped
        \`\`\`
      `);
    });

    it("should preserve indentation", () => {
      const testString = md`
        should preserve indentation
          before code fences
          \`\`\`ts
          inside code fences
          \`\`\`
          and after code fences
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        should preserve indentation
          before code fences
          \`\`\`ts
          inside code fences
          \`\`\`
          and after code fences
      `);
    });

    it("should preserve empty lines", () => {
      const testString = md`
        should preserve empty lines

          before code fences

          \`\`\`ts
          inside code fences

          inside code fences
          \`\`\`

          and after code fences
      `;
      expect(escapeMarkdown(testString)).toBe(md`
        should preserve empty lines

          before code fences

          \`\`\`ts
          inside code fences

          inside code fences
          \`\`\`

          and after code fences
      `);
    });

  });
});
