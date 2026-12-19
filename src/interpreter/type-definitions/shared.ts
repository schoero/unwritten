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

export type SymbolId = Brand<number, "SymbolId">;

export type TypeId = Brand<number, "TypeId">;

export type DeclarationId = Brand<number, "DeclarationId">;
