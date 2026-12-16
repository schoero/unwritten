function escapeString(text: string): string {
  const openingBracketRegex = /(?<!\\)(\[)(?!.*]*\([^)]*\))(?!\[*[ Xx]])/g;
  const closingBracketRegex = /(?<!\[[ Xx])(?<!\\)](?!\([^)]*\))/g;
  const escapedText = text
    .replace(openingBracketRegex, "\\[")
    .replace(closingBracketRegex, "\\]");

  return escapedText;
}

// A closing fence must be at least as long as the opening fence and contain nothing else.
const codeFenceRegex = /^([\t ]*(`{3,})(\w*)[^\n]*\n)([\s\S]*?)(^[\t ]*\2`*[\t ]*$)/gm;

// A code span closes only on a backtick run of the same length and can't span a blank line.
const codeSpanRegex = /(?<!`)(`+)(?!`)(?:(?!\n[\t ]*\n)[\s\S])*?(?<!`)\1(?!`)/g;

// Code is swapped for placeholders instead of escaping the text around it piece by piece, so that brackets are escaped with the whole line in view, e.g. a link whose label is a code span.
export function escapeMarkdown(text: string): string {

  const code: string[] = [];
  const mask = (replacement: string) => `\0${code.push(replacement) - 1}\0`;

  const maskedText = text
    .replace(codeFenceRegex, (_, startFence: string, _ticks: string, language: string, content: string, endFence: string) => {
      const escapedContent = language === "md" || language === "markdown"
        ? escapeMarkdown(content)
        : content;
      return mask(`${startFence}${escapedContent}${endFence}`);
    })
    .replace(codeSpanRegex, codeSpan => mask(codeSpan));

  return escapeString(maskedText).replace(/\0(\d+)\0/g, (_, index: string) => code[Number(index)]);

}
