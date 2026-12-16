import { createSignatureEntity, isEventPropertySymbol } from "unwritten:interpreter:ast/entities/index";
import { getSymbolId, getTypeId } from "unwritten:interpreter:ast/shared/id";
import { getNameByType } from "unwritten:interpreter:ast/shared/name";
import { getPositionByType } from "unwritten:interpreter:ast/shared/position";
import { isThisType } from "unwritten:interpreter:typeguards/types";
import { classifySymbol, getMemberIds } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity.js";
import { TypeKind } from "unwritten:interpreter/enums/type";

import type { ObjectType as TSObjectType } from "typescript";

import type { InferObjectLikeType, ObjectLikeTypeKind } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createObjectLikeType<SpecificObjectLikeTypeKind extends ObjectLikeTypeKind>(ctx: InterpreterContext, type: TSObjectType, kind: SpecificObjectLikeTypeKind = TypeKind.Object as SpecificObjectLikeTypeKind): InferObjectLikeType<SpecificObjectLikeTypeKind> {

  const tsConstructSignatures = type.getConstructSignatures();
  const tsCallSignatures = type.getCallSignatures();
  const tsProperties = type.getProperties();

  // The kind of a member list has to match the kind of the entities its ids point to.
  const accessorSymbols = tsProperties.filter(property => classifySymbol(ctx, property) === EntityKind.Accessor);
  const propertySymbols = tsProperties.filter(property => classifySymbol(ctx, property) === EntityKind.Property);
  const methodSymbols = tsProperties.filter(property => classifySymbol(ctx, property) === EntityKind.Method);

  const constructSignatures = tsConstructSignatures.map(signature => createSignatureEntity(ctx, signature, EntityKind.ConstructSignature));
  const callSignatures = tsCallSignatures.map(signature => createSignatureEntity(ctx, signature, EntityKind.CallSignature));

  const accessors = getMemberIds(ctx, accessorSymbols);
  const methods = getMemberIds(ctx, methodSymbols);
  const properties = getMemberIds(ctx, propertySymbols.filter(property => !isEventPropertySymbol(ctx, property)));
  const events = getMemberIds(ctx, propertySymbols.filter(property => isEventPropertySymbol(ctx, property)));

  const name = getNameByType(ctx, type);
  const symbolId = getSymbolId(ctx, type.symbol);
  const typeId = getTypeId(ctx, type);
  const position = getPositionByType(ctx, type);
  const isThis = isThisType(ctx, type);

  return <InferObjectLikeType<typeof kind>>{
    accessors,
    callSignatures,
    constructSignatures,
    events,
    isThis,
    kind,
    methods,
    name,
    position,
    properties,
    symbolId,
    typeId
  };

}
