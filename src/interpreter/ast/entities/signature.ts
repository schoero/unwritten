import { getTypeParameterIdsByTypes } from "unwritten:interpreter:ast/entities/index";
import { getDeclarationId, getSymbolIdByDeclaration } from "unwritten:interpreter:ast/shared/id";
import { getModifiersByDeclaration } from "unwritten:interpreter:ast/shared/modifiers";
import { getNameByDeclaration } from "unwritten:interpreter:ast/shared/name";
import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { getEntityIds } from "unwritten:interpreter/ast/symbol";

import { getTypeByTypeNodeOrType } from "../type";

import type { SignatureDeclaration, Signature as TSSignature } from "typescript";

import type { SignatureEntity, SignatureEntityKinds } from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createSignatureEntity(ctx: InterpreterContext, signature: TSSignature, kind: SignatureEntityKinds): SignatureEntity {

  // Implicit construct signatures have no declaration.
  const symbolId = signature.declaration && getSymbolIdByDeclaration(ctx, signature.declaration);
  const declarationId = signature.declaration && getDeclarationId(ctx, signature.declaration);
  const position = signature.declaration && getPositionByDeclaration(ctx, signature.declaration);
  const modifiers = signature.declaration && getModifiersByDeclaration(ctx, signature.declaration);
  const jsdocProperties = signature.declaration && getJSDocProperties(ctx, signature.declaration);
  const name = signature.declaration && getNameByDeclaration(ctx, signature.declaration);

  const parameters = getEntityIds(ctx, signature.getParameters());
  const typeParameters = getTypeParameterIdsByTypes(ctx, signature.getTypeParameters());
  const returnType = getReturnTypeBySignature(ctx, signature);

  return {
    ...jsdocProperties,
    declarationId,
    kind,
    modifiers,
    name,
    parameters,
    position,
    returnType,
    symbolId,
    typeParameters
  };

}


function getReturnTypeBySignature(ctx: InterpreterContext, signature: TSSignature) {

  const declaration = signature.getDeclaration() as SignatureDeclaration | undefined;

  const type = getTypeByTypeNodeOrType(ctx, declaration?.type, signature.getReturnType());

  const jsdocProperties = declaration && getJSDocProperties(ctx, declaration);
  const description = jsdocProperties?.returns?.[0]?.content;

  return {
    description,
    ...type
  };

}
