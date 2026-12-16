export type Optional = {
  optional?: boolean;
};

export type Rest = {
  rest?: boolean;
};

export type Modifiers =
  "abstract" | "accessor" | "async" | "override" | "private" | "protected" | "public" | "readonly" | "static" | NativeModifiers;

export type NativeModifiers =
  | "nativePrivate";

export type Position = {
  column: number;
  file: string;
  line: number;
};

type Brand<Value, Name extends string> = Value & { readonly __brand: Name; };

/** Id of a TypeScript symbol. Keys the entities of a model. */
export type SymbolId = Brand<number, "SymbolId">;

/** Id of a TypeScript type. Keys the types of a model. */
export type TypeId = Brand<number, "TypeId">;

/** Id of a TypeScript declaration node. */
export type DeclarationId = Brand<number, "DeclarationId">;
