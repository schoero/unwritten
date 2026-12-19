import { createJSDocReference } from "unwritten:interpreter/ast/jsdoc/reference";
import { JSDocKind } from "unwritten:interpreter/enums/jsdoc";

import type { JSDocLink as TSJSDocLink } from "typescript";

import type { JSDocLink } from "unwritten:interpreter:type-definitions/jsdoc";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createJSDocLink(ctx: InterpreterContext, jsdocLink: TSJSDocLink): JSDocLink {

  const reference = jsdocLink.name && createJSDocReference(ctx, jsdocLink.name);

  const linkName = jsdocLink.name?.getText() ?? "";
  const linkText = jsdocLink.text;

  const urlText = `${linkName}${linkText}`;
  const urlParts = urlText.split("|");

  const link = urlParts[0];
  const text = urlParts[1];

  const kind = JSDocKind.Link;

  return {
    kind,
    link,
    reference,
    text
  };

}
