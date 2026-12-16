import { createSignatureEntity } from "unwritten:interpreter:ast/entities/index";
import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import {
  isCallSignatureDeclaration,
  isConstructSignatureDeclaration,
  isFunctionLikeDeclaration,
  isGetterDeclaration,
  isMethodSignatureDeclaration,
  isSetterDeclaration
} from "unwritten:interpreter:typeguards/declarations";
import { functionOverloadDeclarationFilter } from "unwritten:interpreter:utils/filter";
import { EntityKind } from "unwritten:interpreter/enums/entity.js";
import { assert } from "unwritten:utils/general";

import type { Declaration, Symbol } from "typescript";

import type {
  FunctionLikeEntityKinds,
  InferFunctionLikeEntityKind
} from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createFunctionLikeEntity<Kind extends FunctionLikeEntityKinds>(ctx: InterpreterContext, symbol: Symbol, kind: Kind): InferFunctionLikeEntityKind<Kind> {

  const declarations = symbol.declarations?.flatMap(declaration => (isFunctionLikeDeclaration(ctx, declaration) ||
    isCallSignatureDeclaration(ctx, declaration) ||
    isConstructSignatureDeclaration(ctx, declaration) ||
    isMethodSignatureDeclaration(ctx, declaration)) &&
    isDeclarationOfKind(ctx, declaration, kind)
    ? declaration
    : []);

  const signatureDeclarations = declarations?.filter(declaration => functionOverloadDeclarationFilter(ctx, declaration, symbol));

  const signatures = signatureDeclarations?.map(declaration => {
    const signature = ctx.checker.getSignatureFromDeclaration(declaration);
    assert(signature, "FunctionLike signature is not found");
    return createSignatureEntity(ctx, signature, signatureKindMap[kind]);
  });

  const symbolId = getSymbolId(ctx, symbol);
  const name = getNameBySymbol(ctx, symbol);

  return <InferFunctionLikeEntityKind<Kind>>{
    kind,
    name,
    signatures,
    symbolId
  };

}


// A getter and a setter with the same name share one symbol, so each part only takes its own declarations.
function isDeclarationOfKind(ctx: InterpreterContext, declaration: Declaration, kind: FunctionLikeEntityKinds): boolean {
  switch (kind){
    case EntityKind.Getter:
      return isGetterDeclaration(ctx, declaration);
    case EntityKind.Setter:
      return isSetterDeclaration(ctx, declaration);
    default:
      return !isGetterDeclaration(ctx, declaration) && !isSetterDeclaration(ctx, declaration);
  }
}

const signatureKindMap = {
  [EntityKind.Constructor]: EntityKind.ConstructSignature,
  [EntityKind.Function]: EntityKind.FunctionSignature,
  [EntityKind.Getter]: EntityKind.GetterSignature,
  [EntityKind.Method]: EntityKind.MethodSignature,
  [EntityKind.Setter]: EntityKind.SetterSignature
} as const;
