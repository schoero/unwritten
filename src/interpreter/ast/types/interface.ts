import { getTypeParameterIdsByTypes } from "unwritten:interpreter:ast/entities/index";
import { createObjectLikeType } from "unwritten:interpreter:ast/types/index";
import { TypeKind } from "unwritten:interpreter/enums/type";

import type { InterfaceType as TSInterfaceType } from "typescript";

import type { InterfaceType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createInterfaceByType(ctx: InterpreterContext, type: TSInterfaceType): InterfaceType {

  const objectType = createObjectLikeType(ctx, type, TypeKind.Interface);
  const typeParameters = getTypeParameterIdsByTypes(ctx, type.typeParameters);

  return {
    ...objectType,
    typeParameters
  };

}
