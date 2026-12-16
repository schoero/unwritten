import type { SignatureEntity, TupleMemberEntity } from "unwritten:interpreter:type-definitions/entities";
import type { Modifiers, Position, SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
import type { TypeKind } from "unwritten:interpreter/enums/type";

import type { Name } from "./jsdoc";


type TypeBase<Kind extends TypeKind> = {
  kind: Kind;
  typeId: TypeId;
};

export type Type =
  | AnonymousTypeReferenceType
  | ArrayType
  | ConditionalType
  | ExpressionType
  | FunctionType
  | IndexedAccessType
  | InterfaceType
  | IntersectionType
  | LiteralType
  | MappedType
  | ObjectLikeTypes
  | PrimitiveType
  | TemplateLiteralType
  | TruncatedType
  | TupleType
  | TypeParameterType
  | TypeQueryType
  | TypeReferenceType
  | UnionType
  | UnresolvedType;

export type ReferenceType =
  | AnonymousTypeReferenceType
  | TruncatedType
  | TypeReferenceType;

/** The types a model stores. A stored type is never a reference, so resolving a reference takes one lookup. */
export type StoredType = Exclude<Type, ReferenceType>;

export type MultilineType =
  | ArrayType
  | ClassType
  | ConditionalType
  | FunctionType
  | IndexedAccessType
  | InterfaceType
  | IntersectionType
  | MappedType
  | ObjectLiteralType
  | ObjectType
  | TupleType
  | TypeLiteralType
  | UnionType;

export type PrimitiveTypeKind =
  | TypeKind.Any
  | TypeKind.BigInt
  | TypeKind.BigIntLiteral
  | TypeKind.Boolean
  | TypeKind.BooleanLiteral
  | TypeKind.Never
  | TypeKind.Null
  | TypeKind.Number
  | TypeKind.NumberLiteral
  | TypeKind.String
  | TypeKind.StringLiteral
  | TypeKind.Symbol
  | TypeKind.Undefined
  | TypeKind.Unknown
  | TypeKind.Void;

export type PrimitiveType =
  | AnyType
  | BigIntLiteralType
  | BigIntType
  | BooleanLiteralType
  | BooleanType
  | NeverType
  | NullType
  | NumberLiteralType
  | NumberType
  | StringLiteralType
  | StringType
  | SymbolType
  | UndefinedType
  | UnknownType
  | VoidType;

export type LiteralTypeKind =
  | TypeKind.BigIntLiteral
  | TypeKind.BooleanLiteral
  | TypeKind.NumberLiteral
  | TypeKind.StringLiteral;

export type LiteralType =
  | BigIntLiteralType
  | BooleanLiteralType
  | NumberLiteralType
  | StringLiteralType;

export type ObjectLikeTypeKind =
  | TypeKind.Class
  | TypeKind.Interface
  | TypeKind.Object
  | TypeKind.ObjectLiteral
  | TypeKind.TypeLiteral;

export type ObjectLikeTypes =
  | ClassType
  | InterfaceType
  | ObjectLiteralType
  | ObjectType
  | TypeLiteralType;

export type InferObjectLikeType<Kind extends ObjectLikeTypeKind> =
  Kind extends TypeKind.Class
    ? ClassType
    : Kind extends TypeKind.Interface
      ? InterfaceType
      : Kind extends TypeKind.ObjectLiteral
        ? ObjectLiteralType
        : Kind extends TypeKind.Object
          ? ObjectType
          : Kind extends TypeKind.TypeLiteral
            ? TypeLiteralType
            : never;

export type PrimitiveTypeBase<Kind extends PrimitiveTypeKind> = TypeBase<Kind> & {
  name: Name;
};

export type NumberType = PrimitiveTypeBase<TypeKind.Number>;
export type StringType = PrimitiveTypeBase<TypeKind.String>;
export type BooleanType = PrimitiveTypeBase<TypeKind.Boolean>;
export type BigIntType = PrimitiveTypeBase<TypeKind.BigInt>;
export type SymbolType = PrimitiveTypeBase<TypeKind.Symbol>;
export type VoidType = PrimitiveTypeBase<TypeKind.Void>;
export type UndefinedType = PrimitiveTypeBase<TypeKind.Undefined>;
export type NullType = PrimitiveTypeBase<TypeKind.Null>;
export type NeverType = PrimitiveTypeBase<TypeKind.Never>;
export type UnknownType = PrimitiveTypeBase<TypeKind.Unknown>;
export type AnyType = PrimitiveTypeBase<TypeKind.Any>;

export interface LiteralTypeBase<Kind extends LiteralTypeKind> extends PrimitiveTypeBase<Kind> {
  value: BigInt | boolean | number | string;
}

export interface StringLiteralType extends LiteralTypeBase<TypeKind.StringLiteral> {
  value: string;
}

export interface NumberLiteralType extends LiteralTypeBase<TypeKind.NumberLiteral> {
  value: number;
}

export interface BooleanLiteralType extends LiteralTypeBase<TypeKind.BooleanLiteral> {
  value: boolean;
}

export interface BigIntLiteralType extends LiteralTypeBase<TypeKind.BigIntLiteral> {
  value: BigInt;
}

export interface ObjectLikeTypeBase<Kind extends ObjectLikeTypeKind> extends TypeBase<Kind> {
  accessors: SymbolId[];
  callSignatures: SignatureEntity[];
  constructSignatures: SignatureEntity[];
  events: SymbolId[];
  isThis: boolean;
  methods: SymbolId[];
  properties: SymbolId[];
  name?: Name;
  position?: Position;
  symbolId?: SymbolId;
}

export interface ObjectType extends ObjectLikeTypeBase<TypeKind.Object> {
}

export interface ObjectLiteralType extends ObjectLikeTypeBase<TypeKind.ObjectLiteral> {
}

/** A named type: what the user wrote, or a checker type that has an alias, a class, an interface, an enum or a type parameter as its origin. */
export interface TypeReferenceType extends TypeBase<TypeKind.TypeReference> {
  name: Name;
  position?: Position;
  /** Absent when the name doesn't resolve to an entity of the project, for example a library type. */
  target?: SymbolId;
  typeArguments?: Type[];
}

/** A type without a name of its own, stored in the types of the model. */
export interface AnonymousTypeReferenceType {
  kind: TypeKind.AnonymousTypeReference;
  typeId: TypeId;
}

/** A type that was not built because it keeps creating new instantiations of the same generic. */
export interface TruncatedType {
  kind: TypeKind.Truncated;
  name?: Name;
  target?: SymbolId;
  typeArguments?: Type[];
}

export interface ExpressionType extends TypeBase<TypeKind.Expression> {
  instanceType: Type;
  staticType: Type;
  /** @deprecated Expressions should render the type instead of rendering the name. */
  name?: Name;
  position?: Position;
  typeArguments?: Type[];
}

export interface TypeQueryType extends TypeBase<TypeKind.TypeQuery> {
  name?: Name;
  position?: Position;
  target?: SymbolId;
  typeArguments?: Type[];
}

export interface ArrayType extends TypeBase<TypeKind.Array> {
  type: Type;
  position?: Position;
}

export interface TupleType extends TypeBase<TypeKind.Tuple> {
  members: TupleMemberEntity[];
  position?: Position;
}

/** The unresolved type will be used if a type cannot be parsed, or it is excluded from parsing. */
export interface UnresolvedType extends TypeBase<TypeKind.Unresolved> {
  name?: Name;
  position?: Position;
  symbolId?: SymbolId;
  typeArguments?: Type[];
}

export interface FunctionType extends TypeBase<TypeKind.Function> {
  signatures: SignatureEntity[];
}

export interface ClassType extends ObjectLikeTypeBase<TypeKind.Class> {
  modifiers: Modifiers[];
  name: Name;
  position: Position;
}

export interface UnionType extends TypeBase<TypeKind.Union> {
  types: Type[];
}

export interface IntersectionType extends TypeBase<TypeKind.Intersection> {
  types: Type[];
}

export interface TemplateLiteralType extends TypeBase<TypeKind.TemplateLiteral> {
  spans: string[];
  types: Type[];
  head?: string;
}

export interface TypeLiteralType extends ObjectLikeTypeBase<TypeKind.TypeLiteral> {
}

export interface TypeParameterType extends TypeBase<TypeKind.TypeParameter> {
  name: Name;
  constraint?: Type;
  symbolId?: SymbolId;
}

export interface MappedType extends TypeBase<TypeKind.Mapped> {
  optional: boolean;
  readonly: boolean;
  typeParameter: SymbolId;
  position?: Position;
  valueType?: Type;
}

export interface ConditionalType extends TypeBase<TypeKind.Conditional> {
  checkType: Type;
  extendsType: Type;
  falseType: Type;
  trueType: Type;
}

export interface InterfaceType extends ObjectLikeTypeBase<TypeKind.Interface> {
  name: Name;
  typeParameters?: SymbolId[];
}

export interface IndexedAccessType extends TypeBase<TypeKind.IndexedAccess> {
  indexType: Type;
  objectType: Type;
  type?: Type;
}
