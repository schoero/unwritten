import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { getSymbolId } from "unwritten:interpreter/ast/shared/id";
import { getNameBySymbol } from "unwritten:interpreter/ast/shared/name";
import { getExportRecords } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";

import type { Symbol } from "typescript";

import type { ModuleEntity } from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createModuleEntity(ctx: InterpreterContext, symbol: Symbol): ModuleEntity {

  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];

  const exports = getExportRecords(ctx, symbol);
  const name = getNameBySymbol(ctx, symbol);
  const symbolId = getSymbolId(ctx, symbol);
  const jsdocProperties = declaration && getJSDocProperties(ctx, declaration);
  const position = declaration && getPositionByDeclaration(ctx, declaration);

  const kind = EntityKind.Module;

  return {
    ...jsdocProperties,
    exports,
    kind,
    name,
    position,
    symbolId
  };

}
