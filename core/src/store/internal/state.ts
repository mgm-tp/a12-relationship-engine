// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { EntityInstancePath, FieldInstanceValue } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/**
 * Tracks all changes made during an activity, replacing the legacy mutation layer.
 * @experimental
 */
export interface Changelog {
	/** Ordered list of change entries recorded during the activity, oldest first. */
	changes: Changelog.Change[];
	/**
	 * Rollback checkpoint stack for the changelog. Not part of the public surface.
	 * @internal
	 */
	checkpoints: Changelog.Checkpoint[];
}

/** @experimental */
export namespace Changelog {
	/**
	 * Base type for all changelog entries, discriminated by `kind`. Narrow to a concrete
	 * kind using the per-kind `isInstance` guards, e.g. `Changelog.LinkAdded.isInstance(change)`.
	 *
	 * An entry may carry a flag recording that the user did not make it in this activity. Neither
	 * flag marks the activity dirty.
	 *
	 * `inherited: true` — seeded or injected from a parent activity. These entries:
	 * - are applied to the DocumentGraph (so the form sees the link/document)
	 * - are skipped when computing changes to merge back up to the parent
	 * - are non-editable / non-removable in the UI (enforced in Step 06)
	 * - are still emitted by `effectiveChanges` for the persist path (non-RE parent case)
	 *
	 * `computed: true` — written back by the SCDM computation. The value is real document data: it
	 * is merged back up to the parent and persisted, exactly like a value the user typed.
	 * @experimental
	 */
	export interface Change {
		readonly kind: string;
	}

	/**
	 * Whether the entry came from a parent activity rather than from this one; only these 5 kinds
	 * can carry the flag.
	 * @internal
	 */
	export function isInherited(change: Change): boolean {
		if (
			LinkAdded.isInstance(change) ||
			LinkDeleted.isInstance(change) ||
			LinkDocChanged.isInstance(change) ||
			DocAdded.isInstance(change) ||
			DocChanged.isInstance(change)
		) {
			return change.inherited === true;
		}

		return false;
	}

	/** Whether the SCDM computation wrote the value rather than the user. @internal */
	export function isComputed(change: Change): boolean {
		return DocChanged.isInstance(change) && DocChanged.FieldPatch.isInstance(change) && change.computed === true;
	}

	/** @internal */
	export type CheckpointScope = "detachedRepeat" | string;

	/** @internal */
	export interface Checkpoint {
		readonly id: string;
		readonly scope: CheckpointScope;
		readonly changeCount: number;
		readonly createdAt: number;
	}

	/** A link was added between the source entity and a target document. */
	export interface LinkAdded extends Change {
		readonly kind: "linkAdded";
		readonly linkId: string;
		readonly linkRef: Relationship.LinkRef;
		readonly linkDocument?: object;
		/** Snapshot of the target document, captured when the overview is in exclude mode. */
		readonly targetDocument?: object;
		/** Target document model id, captured alongside targetDocument. */
		readonly targetDocumentModelName?: string;
		/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
		readonly inherited?: boolean;
	}

	/** @experimental */
	export namespace LinkAdded {
		/** @experimental */
		export function isInstance(change: Change): change is LinkAdded {
			return change.kind === "linkAdded";
		}
	}

	/** A link between the source entity and a target document was removed. */
	export interface LinkDeleted extends Change {
		readonly kind: "linkDeleted";
		readonly linkId: string;
		readonly linkRef: Relationship.LinkRef;
		/**
		 * The link's document as it stood in the Document Graph at deletion time, captured so the
		 * deletion can be undone without needing a prior `LinkAdded` entry (e.g. for links loaded
		 * from the server rather than created in this session).
		 */
		readonly linkDocument?: object;
		/** Captured at deletion time because the Document Graph node for this link is pruned before `effectiveChanges()` runs. */
		readonly linkDocRef?: string;
		/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
		readonly inherited?: boolean;
	}

	/** @experimental */
	export namespace LinkDeleted {
		/** @experimental */
		export function isInstance(change: Change): change is LinkDeleted {
			return change.kind === "linkDeleted";
		}
	}

	/** The link document (or a field within it) was changed. @experimental */
	export type LinkDocChanged = LinkDocChanged.FieldPatch | LinkDocChanged.DocumentReplacement;

	/** @experimental */
	export namespace LinkDocChanged {
		export function isInstance(change: Change): change is LinkDocChanged {
			return change.kind === "linkDocChanged";
		}

		/** Field-level patch: replaces a single field at `path` in the link document. @experimental */
		export interface FieldPatch extends Change {
			readonly kind: "linkDocChanged";
			readonly linkId: string;
			readonly linkRef: Relationship.LinkRef;
			/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
			readonly inherited?: boolean;
			readonly documentModelName: string;
			readonly path: EntityInstancePath;
			readonly value: FieldInstanceValue;
			readonly linkDocument?: never;
		}

		export namespace FieldPatch {
			export function isInstance(change: LinkDocChanged): change is FieldPatch {
				return change.linkDocument === undefined;
			}
		}

		/** Full link-document replacement: overwrites the entire link document. @experimental */
		export interface DocumentReplacement extends Change {
			readonly kind: "linkDocChanged";
			readonly linkId: string;
			readonly linkRef: Relationship.LinkRef;
			/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
			readonly inherited?: boolean;
			readonly linkDocument: object;
			readonly documentModelName: string;
			readonly path?: never;
			readonly value?: never;
		}

		export namespace DocumentReplacement {
			export function isInstance(change: LinkDocChanged): change is DocumentReplacement {
				return change.linkDocument !== undefined;
			}
		}
	}

	/** A new document was added to the document graph. */
	export interface DocAdded extends Change {
		readonly kind: "docAdded";
		readonly docRef: string;
		readonly document: object;
		readonly documentModelName: string;
		/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
		readonly inherited?: boolean;
	}

	/** @experimental */
	export namespace DocAdded {
		/** @experimental */
		export function isInstance(change: Change): change is DocAdded {
			return change.kind === "docAdded";
		}
	}

	/** An existing document (or a field within it) was changed. @experimental */
	export type DocChanged = DocChanged.FieldPatch | DocChanged.DocumentReplacement;

	/** @experimental */
	export namespace DocChanged {
		export function isInstance(change: Change): change is DocChanged {
			return change.kind === "docChanged";
		}

		/** Field-level patch: replaces a single field at `path` with `value`. @experimental */
		export interface FieldPatch extends Change {
			readonly kind: "docChanged";
			readonly documentModelName: string;
			readonly docRef: string;
			/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
			readonly inherited?: boolean;
			/** When true, the SCDM computation wrote this value, not the user. See `Changelog.Change` for semantics. */
			readonly computed?: boolean;
			readonly path: EntityInstancePath;
			readonly value: FieldInstanceValue;
			readonly document?: never;
		}

		export namespace FieldPatch {
			export function isInstance(change: DocChanged): change is FieldPatch {
				return change.document === undefined;
			}
		}

		/** Full document replacement: overwrites the entire document body. @experimental */
		export interface DocumentReplacement extends Change {
			readonly kind: "docChanged";
			readonly documentModelName: string;
			readonly docRef: string;
			/** When true, this entry was seeded/injected from a parent activity. See `Changelog.Change` for semantics. */
			readonly inherited?: boolean;
			readonly document: object;
			readonly path?: never;
			readonly value?: never;
		}

		export namespace DocumentReplacement {
			export function isInstance(change: DocChanged): change is DocumentReplacement {
				return change.document !== undefined;
			}
		}
	}

	/**
	 * Replaces the CDM root document entirely with a freshly computed snapshot.
	 * Always targets {@link DocumentGraph.ROOT_DOC_REF} — no explicit `docRef` needed.
	 * Never persisted to the backend; excluded from save, merge, and seeding paths.
	 * Does not set the dirty flag on data holders.
	 * @internal
	 */
	export interface CdmRootComputed extends Change {
		readonly kind: "cdmRootComputed";
		readonly document: object;
		readonly documentModelName: string;
	}

	/** @internal */
	export namespace CdmRootComputed {
		/** @internal */
		export function isInstance(change: Change): change is CdmRootComputed {
			return change.kind === "cdmRootComputed";
		}
	}

	/**
	 * Caches a resolved sub-document-graph fragment fetched for a CDM `linkAdded` entry.
	 * Emitted by `LoadSubDocumentGraphHandler` after fetching and resolving a groupPath subtree.
	 *
	 * Stored in the changelog so that rollback and merge can replay sub-document-graph data
	 * without re-fetching from the server. CDM only — never emitted for non-CDM activities.
	 * Never persisted to the backend; excluded from save paths.
	 * @internal
	 */
	export interface SubDocumentGraphAdded extends Change {
		readonly kind: "subDocumentGraphAdded";
		readonly relationshipModelName: string;
		readonly documents: Record<string, DocumentGraph.Document>;
		readonly links: DocumentGraph.Link[];
	}

	/** @internal */
	export namespace SubDocumentGraphAdded {
		/** @internal */
		export function isInstance(change: Change): change is SubDocumentGraphAdded {
			return change.kind === "subDocumentGraphAdded";
		}
	}
}

/** @internal */
export interface DocumentGraph {
	documents: DocumentGraph.Documents;
	links: DocumentGraph.Links;
	changelogIndex: number;
}

/** @internal */
export namespace DocumentGraph {
	export const ROOT_DOC_REF = "cddDocument/0";

	export type LoadingState = "missing" | "loading" | "loaded" | "error";

	export type Document =
		| {
				readonly docRef: string;
				readonly document: object;
				readonly documentModelName: string;
				readonly loadingState: "loaded";
		  }
		| {
				readonly docRef: string;
				readonly loadingState: Exclude<LoadingState, "loaded">;
		  };

	export interface Documents {
		readonly byDocRef: Record<string, Document>;
	}

	export interface Links {
		readonly byId: LinksById;
		// `byRms` (per-RM lookup with ordering) is intentionally omitted. Add it when a feature actually needs per-relationship-model ordering — at that point, ensure inserts are properly ordered.
		readonly linkIdsByDocId: { [docId: string]: string[] | undefined };
	}

	export interface LinksById {
		[id: string]: Link;
	}
	export interface Link {
		readonly linkRef: Relationship.LinkRef;
		/**
		 * If not null/undefined, the linkDocument can be found in the dg docs
		 */
		readonly linkDocRef?: string | null;
	}
}

/** @internal */
export type Cdd = object;

/**
 * UI state for the relationship engine, stored in the default data holder's slices.
 * @internal
 */
export interface RelationshipEngineUiState {
	readonly dialog: Dialog;
}

/** @internal */
export namespace RelationshipEngineUiState {
	export const SLICE_KEY = "relationshipEngineUiState";

	export function empty(): RelationshipEngineUiState {
		return { dialog: null };
	}
}

/**
 * Dialog state for the relationship engine UI.
 * Similar pattern to tree-engine's dialog handling.
 * @experimental
 */
export type Dialog = Dialog.VariantSelection | Dialog.Edit | null;

/** @experimental */
export namespace Dialog {
	/** @experimental */
	export enum Type {
		VARIANT_SELECTION = "variantSelection",
		EDIT = "edit"
	}

	/** @experimental */
	export interface BaseDialog {
		readonly type: Type;
	}
	/** @experimental */
	export namespace BaseDialog {
		/** @experimental */
		export function isAssignableFrom(o: unknown): o is BaseDialog {
			return typeof o === "object" && o !== null && "type" in o;
		}
	}

	/**
	 * Dialog state for selecting a variant/subtype when creating a new entity.
	 * @experimental
	 */
	export interface VariantSelection extends BaseDialog {
		readonly type: Type.VARIANT_SELECTION;
		/** The document model ID of the target type to select a variant for */
		readonly targetDocumentModelId: string;
		/** Context information for the action that triggered this dialog */
		readonly context: VariantSelection.Context;
	}

	/** @experimental */
	export namespace VariantSelection {
		/** @experimental */
		export interface Context {
			readonly activityId: string;
			readonly instanceId: string;
			readonly relationshipName: string;
			readonly targetRole: string;
			readonly sourceDocRef: string;
			readonly sourceRole: string;
		}

		/** @experimental */
		export function isAssignableFrom(o: unknown): o is VariantSelection {
			return BaseDialog.isAssignableFrom(o) && o.type === Type.VARIANT_SELECTION;
		}
	}

	/**
	 * Dialog state for editing a link in a TableList component.
	 * @experimental
	 */
	export interface Edit extends BaseDialog {
		readonly type: Type.EDIT;
		/** The activity ID containing the TableList */
		readonly activityId: string;
		/** The instance ID of the TableList */
		readonly instanceId: string;
		/** Checkpoint ID pushed when the dialog was opened; used to rollback on cancel */
		readonly checkpointId: string;
	}

	/** @experimental */
	export namespace Edit {
		/** @experimental */
		export function isAssignableFrom(o: unknown): o is Edit {
			return BaseDialog.isAssignableFrom(o) && o.type === Type.EDIT;
		}
	}
}
