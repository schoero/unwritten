import type { StoredEntity } from "./entities";
import type { SymbolId, TypeId } from "./shared";
import type { StoredType } from "./types";


export interface Model {
  entities: Record<SymbolId, StoredEntity>;
  /** The entry files. */
  sourceFiles: SymbolId[];
  types: Record<TypeId, StoredType>;
}
