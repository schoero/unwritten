import type { Symbol } from "typescript";

import type { InterpreterContext } from "unwritten:type-definitions/context";

import type { SymbolId, TypeId } from "./shared";


/** Builds run one after another from a queue, so the call stack doesn't show which builds led to the running one. Recursion detection follows this chain instead. */
export interface DiscoveryChain {
  identity: Symbol;
  parent: DiscoveryChain | undefined;
  typeId: TypeId;
}

export interface BuildJob {
  chain: DiscoveryChain | undefined;
  build: (ctx: InterpreterContext) => void;
}

/** Ids whose build is queued or running. The model only receives complete entries. */
export interface PendingBuilds {
  entities: Set<SymbolId>;
  types: Set<TypeId>;
}
