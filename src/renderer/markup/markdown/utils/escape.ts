function escapeString(text: string): string {
  const openingBracketRegex = /(?<!\\)(\[)(?!.*]*\([^)]*\))(?!\[*[ Xx]])/g;
  const closingBracketRegex = /(?<!\[[ Xx])(?<!\\)](?!\([^)]*\))/g;
  const escapedText = text
    .replace(openingBracketRegex, "\\[")
    .replace(closingBracketRegex, "\\]");

  return escapedText;
}

function escapeOutside(text: string, regex: RegExp, escapeText: (text: string) => string, escapeMatch: (match: RegExpExecArray) => string): string {

  let result = "";
  let lastIndex = 0;

  for(const match of text.matchAll(regex)){
    result += escapeText(text.slice(lastIndex, match.index));
    result += escapeMatch(match);
    lastIndex = match.index + match[0].length;
  }

  return result + escapeText(text.slice(lastIndex));

}

export function escapeCodeSpans(text: string): string {
  const codeSpanRegex = /(`+)[\s\S]*?\1/g;
  return escapeOutside(text, codeSpanRegex, escapeString, ([codeSpan]) => codeSpan);
}

export function escapeCodeFences(text: string): string {
  const codeFenceRegex = /^([\t ]*```(\w*)[^\n]*\n)([\s\S]*?)(^[\t ]*```)/gm;
  return escapeOutside(text, codeFenceRegex, escapeCodeSpans, ([_, startFence, language, code, endFence]) => {
    const escapedCode = language === "md" || language === "markdown"
      ? escapeMarkdown(code)
      : code;
    return `${startFence}${escapedCode}${endFence}`;
  });
}

export function escapeMarkdown(text: string): string {
  return escapeCodeFences(text);
}
