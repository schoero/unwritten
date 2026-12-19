import type {
  DeclarationId,
  Modifiers,
  Position,
  SymbolId,
  TypeId
} from "unwritten:interpreter:type-definitions/shared";
import type { ExpressionType, Type } from "unwritten:interpreter:type-definitions/types";
import type { EntityKind } from "unwritten:interpreter/enums/entity";
import type { PartialByKey } from "unwritten:type-definitions/utils";

import type { Description, JSDocProperties, Name } from "./jsdoc";


type EntityBase<Kind extends EntityKind> = {
  kind: Kind;
};

export type ExportableEntityKinds =
  | EntityKind.Class
  | EntityKind.Enum
  | EntityKind.ExportAssignment
  | EntityKind.Function
  | EntityKind.Interface
  | EntityKind.Module
  | EntityKind.Namespace
  | EntityKind.TypeAlias
  | EntityKind.Variable;

export type ExportableEntity =
  | ClassEntity
  | EnumEntity
  | ExportAssignmentEntity
  | FunctionEntity
  | InterfaceEntity
  | ModuleEntity
  | NamespaceEntity
  | TypeAliasEntity
  | VariableEntity;

export type LinkableEntity =
  | ExportableEntity
  | ParameterEntity
  | PropertyEntity
  | SignatureEntity
  | TypeParameterEntity;

export type FunctionLikeEntityKinds =
  | EntityKind.Constructor
  | EntityKind.Function
  | EntityKind.Getter
  | EntityKind.Method
  | EntityKind.Setter;

export type FunctionLikeEntity =
  | ConstructorEntity
  | FunctionEntity
  | GetterEntity
  | MethodEntity
  | SetterEntity;

export type SignatureEntityKinds =
  | EntityKind.CallSignature
  | EntityKind.ConstructSignature
  | EntityKind.FunctionSignature
  | EntityKind.GetterSignature
  | EntityKind.MethodSignature
  | EntityKind.SetterSignature;

export type InferFunctionLikeEntityKind<Kind extends FunctionLikeEntityKinds> =
  Kind extends EntityKind.Constructor
    ? ConstructorEntity
    : Kind extends EntityKind.Function
      ? FunctionEntity
      : Kind extends EntityKind.Getter
        ? GetterEntity
        : Kind extends EntityKind.Method
          ? MethodEntity
          : Kind extends EntityKind.Setter
            ? SetterEntity
            : never;

export type StoredEntity =
  | AccessorEntity
  | ClassEntity
  | ConstructorEntity
  | EnumEntity
  | EnumMemberEntity
  | ExportAssignmentEntity
  | FunctionEntity
  | InterfaceEntity
  | MethodEntity
  | ModuleEntity
  | NamespaceEntity
  | ParameterEntity
  | PropertyEntity
  | SourceFileEntity
  | TypeAliasEntity
  | TypeParameterEntity
  | VariableEntity;

export type StoredEntityKind = StoredEntity["kind"];

export type Entity =
  | GetterEntity
  | SetterEntity
  | SignatureEntity
  | StoredEntity
  | TupleMemberEntity;

export interface PropertyEntity extends EntityBase<EntityKind.Property>, JSDocProperties {
  name: Name;
  symbolId: SymbolId;
  type: Type;
  declarationId?: DeclarationId;
  initializer?: Type;
  modifiers?: Modifiers[];
  optional?: boolean;
  position?: Position;
}

export interface TupleMemberEntity extends EntityBase<EntityKind.TupleMember>, JSDocProperties {
  optional: boolean;
  rest: boolean;
  type: Type;
  name?: Name;
  position?: Position;
}

export interface FunctionLikeEntityBase<Kind extends FunctionLikeEntityKinds> extends EntityBase<Kind> {
  signatures: SignatureEntity[];
  symbolId: SymbolId;
  name?: Name;
}

export interface FunctionEntity extends FunctionLikeEntityBase<EntityKind.Function> {
}

export interface SignatureEntity extends EntityBase<SignatureEntityKinds>, JSDocProperties {
  returnType: Type & { description?: Description; };
  declarationId?: DeclarationId;
  modifiers?: Modifiers[];
  name?: Name;
  parameters?: SymbolId[];
  position?: Position;
  symbolId?: SymbolId;
  typeParameters?: SymbolId[];
}

export interface ExplicitSignatureEntity extends SignatureEntity {
  declarationId: DeclarationId;
}

export interface ParameterEntity extends EntityBase<EntityKind.Parameter>, JSDocProperties {
  declarationId: DeclarationId;
  name: Name;
  optional: boolean;
  rest: boolean;
  symbolId: SymbolId;
  type: Type;
  initializer?: Type;
  position?: Position;
}

export interface InterfaceEntity extends EntityBase<EntityKind.Interface>, JSDocProperties {
  callSignatures: SignatureEntity[];
  constructSignatures: SignatureEntity[];
  events: SymbolId[];
  getterSignatures: SignatureEntity[];
  methodSignatures: SignatureEntity[];
  name: Name;
  properties: SymbolId[];
  setterSignatures: SignatureEntity[];
  symbolId: SymbolId;
  typeId: TypeId;
  declarationId?: DeclarationId;
  heritage?: ExpressionType[];
  position?: Position;
  typeParameters?: SymbolId[];
}

export interface MergedInterfaceEntity extends Omit<InterfaceEntity, "declarationId"> {
  declarations: InterfaceDeclarationEntity[];
}

export type InterfaceDeclarationEntity = PartialByKey<InterfaceEntity, "symbolId" | "typeId">;

export interface ClassEntity extends EntityBase<EntityKind.Class>, JSDocProperties {
  accessors: SymbolId[];
  declarationId: DeclarationId;
  events: SymbolId[];
  methods: SymbolId[];
  modifiers: Modifiers[];
  name: Name;
  properties: SymbolId[];
  symbolId: SymbolId;
  typeId: TypeId;
  ctor?: SymbolId;
  heritage?: ExpressionType;
  position?: Position;
  typeParameters?: SymbolId[];
}

export interface ConstructorEntity extends FunctionLikeEntityBase<EntityKind.Constructor> {}

export interface MethodEntity extends FunctionLikeEntityBase<EntityKind.Method> {}

export interface SetterEntity extends FunctionLikeEntityBase<EntityKind.Setter> {}

export interface GetterEntity extends FunctionLikeEntityBase<EntityKind.Getter> {}

/** A getter and a setter share one symbol, so the model stores them together. */
export interface AccessorEntity extends EntityBase<EntityKind.Accessor> {
  name: Name;
  symbolId: SymbolId;
  getter?: GetterEntity;
  setter?: SetterEntity;
}

export interface VariableEntity extends EntityBase<EntityKind.Variable>, JSDocProperties {
  declarationId: DeclarationId;
  modifiers: Modifiers[];
  name: Name;
  symbolId: SymbolId;
  type: Type;
  position?: Position;
}

export interface TypeAliasEntity extends EntityBase<EntityKind.TypeAlias>, JSDocProperties {
  declarationId: DeclarationId;
  name: Name;
  symbolId: SymbolId;
  type: Type;
  position?: Position;
  typeParameters?: SymbolId[];
}

export interface ExportAssignmentEntity extends EntityBase<EntityKind.ExportAssignment>, JSDocProperties {
  name: Name;
  symbolId: SymbolId;
  type: Type;
  position?: Position;
}

export interface EnumEntity extends EntityBase<EntityKind.Enum>, JSDocProperties {
  members: SymbolId[];
  name: Name;
  symbolId: SymbolId;
  declarationId?: DeclarationId;
  position?: Position;
}

export interface MergedEnumEntity extends Omit<EnumEntity, "declarationId"> {
  declarations: EnumDeclarationEntity[];
}

export interface EnumDeclarationEntity extends JSDocProperties {
  declarationId: DeclarationId;
  members: SymbolId[];
  position?: Position;
}

export interface EnumMemberEntity extends EntityBase<EntityKind.EnumMember>, JSDocProperties {
  declarationId: DeclarationId;
  name: Name;
  symbolId: SymbolId;
  type: Type;
  position?: Position;
}

export interface ExportRecord {
  /** Differs from the name of the entity when it is exported under another one, as in `export { a as b }`. */
  name: Name;
  symbolId: SymbolId;
}

export interface ModuleEntity extends EntityBase<EntityKind.Module>, JSDocProperties {
  exports: ExportRecord[];
  name: Name;
  symbolId: SymbolId;
  position?: Position;
}

export interface SourceFileEntity extends EntityBase<EntityKind.SourceFile> {
  exports: ExportRecord[];
  name: Name;
  path: string;
  symbolId: SymbolId;
}

export interface NamespaceEntity extends EntityBase<EntityKind.Namespace>, JSDocProperties {
  exports: ExportRecord[];
  name: Name;
  symbolId: SymbolId;
  declarationId?: DeclarationId;
  position?: Position;
}

export interface TypeParameterEntity extends EntityBase<EntityKind.TypeParameter>, JSDocProperties {
  declarationId: DeclarationId;
  name: Name;
  symbolId: SymbolId;
  constraint?: Type;
  initializer?: Type;
  position?: Position;
}
