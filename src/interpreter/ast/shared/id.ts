import { getSymbolByDeclaration } from "unwritten:interpreter/utils/ts";

import type { Declaration, Symbol, Type } from "typescript";

import type { DeclarationId, SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function getSymbolId(ctx: InterpreterContext, symbol: Symbol): SymbolId {
  ensureSymbolHasId(ctx, symbol);
  // @ts-expect-error - Internal API
  return symbol.id;
}

export function getDeclarationId(ctx: InterpreterContext, declaration: Declaration): DeclarationId {
  ensureDeclarationHasId(ctx, declaration);
  // @ts-expect-error - Internal API
  return declaration.id;
}

export function getSymbolIdByDeclaration(ctx: InterpreterContext, declaration: Declaration): SymbolId | undefined {
  const symbol = getSymbolByDeclaration(ctx, declaration);
  return symbol && getSymbolId(ctx, symbol);
}

export function getSymbolIdByType(ctx: InterpreterContext, type: Type): SymbolId | undefined {
  const symbol = type.symbol as Symbol | undefined;
  return symbol && getSymbolId(ctx, symbol);
}

export function getTypeId(ctx: InterpreterContext, type: Type): TypeId {
  ensureTypeHasId(ctx, type);
  // @ts-expect-error - Internal API
  return type.id;
}


export function ensureSymbolHasId(ctx: InterpreterContext, symbol: Symbol) {

  // If a symbol has no id, we need to let it interact with the checker to get an id.

  // @ts-expect-error - Internal API
  if(!symbol.id){
    ctx.checker.symbolToString(symbol);
  }

}

export function ensureDeclarationHasId(ctx: InterpreterContext, declaration: Declaration) {

  // If a declaration has no id, we need to let it interact with the checker to get an id.

  // @ts-expect-error - Internal API
  if(!declaration.id){
    ctx.checker.getSymbolAtLocation(declaration);
  }

}


export function ensureTypeHasId(ctx: InterpreterContext, type: Type) {

  // If a type has no id, we need to let it interact with the checker to get an id.

  // @ts-expect-error - Internal API
  if(!type.id){
    ctx.checker.typeToString(type);
  }

}
