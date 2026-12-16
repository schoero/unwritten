import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getExportRecords } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { assert } from "unwritten:utils/general";

import type { Symbol } from "typescript";

import type { SourceFileEntity } from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createSourceFileEntity(ctx: InterpreterContext, symbol: Symbol): SourceFileEntity {

  const { getFileName } = ctx.dependencies.path;

  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];

  assert(declaration, "Source file symbol has no declaration");

  const exports = getExportRecords(ctx, symbol);
  const symbolId = getSymbolId(ctx, symbol);
  const path = declaration.getSourceFile().fileName;
  const name = getFileName(path);
  const kind = EntityKind.SourceFile;

  return {
    exports,
    kind,
    name,
    path,
    symbolId
  };

}
