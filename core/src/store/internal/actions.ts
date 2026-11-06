/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { actionCreatorFactory } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { Relationship as RelationshipApi } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { RelationshipModel, QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipUiModel } from "../../models/index.js";

import type { Dialog, Changelog } from "./state.js";

/**
 * Redux action definitions for the Relationship Engine store, grouped into `Commands`
 * (reducer-handled, may change state) and `Events` (fire-and-forget notifications).
 * @experimental
 */
export namespace RelationshipEngineActions {
	/**
	 * Command actions are handled by some reducer and may change the state.
	 * It’s a one-to-one connection between a producer (who sends the command)
	 * and a consumer (who takes and executes the command).
	 */
	export namespace Commands {
		const actionCreator = actionCreatorFactory("RelationshipEngine/Command");

		/**
		 * Command to create dataholders:
		 * - mutation dh
		 * - one dh per candidate instance
		 * - one dh per link instance
		 * @internal
		 */
		export const initDataHolders = actionCreator<InitDataHoldersPayload>("INIT_DATA_HOLDERS");
		/** @internal */
		export interface UiModelInstance {
			readonly uiModelId: string;
			readonly sourceDocId: string;
			readonly configuration: RelationshipUiModel.Content;
			readonly relationshipModel?: RelationshipModel;
			readonly formModelPath: string | null;
		}

		/** @internal */
		export interface InitDataHoldersPayload {
			readonly activityId: string;
			readonly instances: UiModelInstance[];
		}

		/** @internal */
		export const setDataHolders = actionCreator<SetDataHoldersPayload>("SET_DATA_HOLDERS");
		/** @internal */
		export interface SetDataHoldersPayload {
			readonly activityId: string;
			readonly dataHolders: UpdatedDataHolder[];
		}

		/** @internal */
		export interface UpdatedDataHolder<T = {}> extends Partial<Activity.DataHolder<T>> {
			readonly descriptor: Activity.DataHolderDescriptor;
			readonly thumbnails?: Record<string, string>;
		}

		/** Consistent with `ThumbnailSelectors` being `@internal`. @internal */
		export const setThumbnails = actionCreator<SetThumbnailsPayload>("SET_THUMBNAILS");
		/** @internal */
		export interface SetThumbnailsPayload {
			readonly activityId: string;
			readonly thumbnails: Record<string, string>;
		}

		/** @internal */
		export const setSourceEntities = actionCreator<SetSourceEntitiesPayload>("SET_SOURCE_ENTITIES");
		/** @internal */
		export interface SetSourceEntitiesPayload {
			readonly activityId: string;
			readonly updates: ReadonlyArray<{
				readonly descriptor: Activity.DataHolderDescriptor;
				readonly sourceEntity: { docRef: string | null; role: string };
			}>;
		}

		/**
		 * Records that a new drafting document was created for a DetachedRepeat row.
		 * The data holder identified by `instanceId` stores the mapping so that
		 * subsequent field-value changes targeting the row can be attributed to the
		 * correct drafting document rather than the source document.
		 * @internal
		 */
		export const trackActiveDetachedRepeatRow = actionCreator<TrackActiveDetachedRepeatRowPayload>(
			"TRACK_ACTIVE_DETACHED_REPEAT_ROW"
		);

		/** @internal */
		export interface TrackActiveDetachedRepeatRowPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly rowInstancePath: EntityInstancePath;
			readonly docRef: string;
			readonly documentModelName: string;
		}

		/**
		 * Clears the `activeDetachedRepeatRow` from a `SelectedItemsDataHolder` after the
		 * DetachedRepeat form is either committed (finalized with a `linkAdded`) or
		 * cancelled (drafting document rolled back via checkpoint).
		 * @internal
		 */
		export const clearActiveDetachedRepeatRow = actionCreator<ClearActiveDetachedRepeatRowPayload>(
			"CLEAR_ACTIVE_DETACHED_REPEAT_ROW"
		);

		/** @internal */
		export interface ClearActiveDetachedRepeatRowPayload {
			readonly activityId: string;
			readonly instanceId: string;
		}

		/**
		 * Records a changelog change for programmatic change recording; the changelog is the
		 * architecture's public change-tracking concept, so this command is the natural
		 * consumer-facing write surface for recording a single change.
		 * @experimental
		 */
		export const addChangeLog = actionCreator<AddChangeLogPayload>("ADD_CHANGE_LOG");

		/** Payload for {@link RelationshipEngineActions.Commands.addChangeLog}. @experimental */
		export interface AddChangeLogPayload {
			readonly activityId: string;
			readonly change: Changelog.Change;
		}

		/**
		 * Records multiple changelog changes in one dispatch; see {@link RelationshipEngineActions.Commands.addChangeLog}.
		 * @experimental
		 */
		export const addChangeLogs = actionCreator<AddChangeLogsPayload>("ADD_CHANGE_LOGS");

		/** Payload for {@link RelationshipEngineActions.Commands.addChangeLogs}. @experimental */
		export interface AddChangeLogsPayload {
			readonly activityId: string;
			readonly changes: Changelog.Change[];
		}

		/** @internal */
		export const pushChangelogCheckpoint = actionCreator<PushChangelogCheckpointPayload>("PUSH_CHANGELOG_CHECKPOINT");

		/** @internal */
		export interface PushChangelogCheckpointPayload {
			readonly activityId: string;
			readonly checkpointId: string;
			readonly scope: Changelog.CheckpointScope;
			readonly createdAt: number;
		}

		/** @internal */
		export const resolveChangelogCheckpoint =
			actionCreator<ResolveChangelogCheckpointPayload>("RESOLVE_CHANGELOG_CHECKPOINT");

		/** @internal */
		export interface ResolveChangelogCheckpointPayload {
			readonly activityId: string;
			readonly checkpointId?: string;
			readonly scope: Changelog.CheckpointScope;
			readonly outcome: "commit" | "rollback";
		}

		/**
		 * Seeds a child activity changelog with the parent's existing changes.
		 * @internal
		 */
		export const seedChangelog = actionCreator<SeedChangelogPayload>("SEED_CHANGELOG");
		/** @internal */
		export interface SeedChangelogPayload {
			readonly activityId: string; // child activity id
			readonly changes: Changelog.Change[];
		}

		/**
		 * Merges a child activity changelog back into the parent.
		 * @internal
		 */
		export const mergeChangelog = actionCreator<MergeChangelogPayload>("MERGE_CHANGELOG");
		/** @internal */
		export interface MergeChangelogPayload {
			readonly activityId: string;
			readonly childActivityId: string;
			readonly changes: Changelog.Change[];
		}

		/**
		 * Fetches subtree projections (CDM or flat) for changelog apply (batched, one RPC call for all
		 * linkAdded entries).
		 * @internal
		 */
		export const loadSubDocumentGraphs = actionCreator.async<
			LoadSubDocumentGraphs.Params,
			LoadSubDocumentGraphs.Result
		>("LOAD_SUB_DOCUMENT_GRAPHS");

		/** @internal */
		export namespace LoadSubDocumentGraphs {
			export interface Subtree {
				readonly relationshipName: string;
				/** Omitted for a flat single-document fetch (no CDM subtree projection). */
				readonly groupPath?: ModelPath;
				/** rootDocRef of the CDM root document, or of the fetched document for a flat fetch */
				readonly docRef: string;
				/**
				 * Composed Document Model id, or the plain document model name of the fetched document;
				 * the handler resolves which projection to use.
				 */
				readonly targetDocumentModel: string;
			}

			export interface Params {
				readonly activityId: string;
				readonly subtrees: ReadonlyArray<Subtree>;
				/** Skips `resetLoadingState` in the `.done`/`.failed` reducers so an inline fetch can't restate an in-flight outer load's holders. */
				readonly preserveLoadingState?: boolean;
			}

			export interface SubtreeResult {
				readonly relationshipName: string;
				readonly projection: QueryJsonRpc2Response.DocumentGraphProjection;
				/** Resolved sub-document-graph fragment, ready to cache in the changelog. */
				readonly fragment: Changelog.SubDocumentGraphAdded;
			}

			export interface Result {
				readonly subtrees: ReadonlyArray<SubtreeResult>;
			}
		}

		/**
		 * Sets the dialog state for variant selection and other dialogs.
		 * @internal
		 */
		export const setDialogState = actionCreator<SetDialogStatePayload>("SET_DIALOG_STATE");
		/** @internal */
		export interface SetDialogStatePayload {
			readonly activityId: string;
			readonly state: Dialog;
		}

		/** @internal */
		export const setDropdownData = actionCreator<SetDropdownDataPayload>("SET_DROPDOWN_DATA");
		/** @internal */
		export interface SetDropdownDataPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly availableItems: DropdownDocumentItem[];
			readonly availableItemsFullCount: number;
			readonly selectedItem?: DropdownDocumentItem;
			readonly links?: ReadonlyArray<DropdownLinkData>;
		}

		/** @internal */
		export interface DropdownDocumentItem {
			readonly docRef: string;
			readonly document: object;
			readonly documentModelName: string;
		}

		/** @internal */
		export interface DropdownLinkData {
			readonly linkRef: RelationshipApi.LinkRef;
			readonly linkDocument?: object;
		}

		/** @internal */
		export const setDropdownLoading = actionCreator<SetDropdownLoadingPayload>("SET_DROPDOWN_LOADING");
		/** @internal */
		export interface SetDropdownLoadingPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly isLoading: boolean;
		}

		/** @internal */
		export const setDropdownSearchState = actionCreator<SetDropdownSearchStatePayload>("SET_DROPDOWN_SEARCH_STATE");
		/** @internal */
		export interface SetDropdownSearchStatePayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly searchText?: string;
			readonly pageNumber?: number;
		}

		/** @internal */
		export const setPreProcessed = actionCreator<SetPreProcessedPayload>("SET_PRE_PROCESSED");
		/** @internal */
		export interface SetPreProcessedPayload {
			readonly activityId: string;
		}
	}

	/**
	 * Event actions will not lead to state changes, because no reducer is bound
	 * to it. It’s send by a producer which doesn’t know and doesn’t care about
	 * the consumers of the event.
	 */
	export namespace Events {
		const actionCreator = actionCreatorFactory("RelationshipEngine/Event");

		/**
		 * Fired after a link has been added to the document graph — a structural-change
		 * notification consumers can observe via middleware/saga.
		 * @experimental
		 */
		export const linkAdded = actionCreator<LinkAddedPayload>("LINK_ADDED");
		/** Payload for {@link RelationshipEngineActions.Events.linkAdded}. @experimental */
		export interface LinkAddedPayload {
			readonly activityId: string;
			readonly linkRef: RelationshipApi.LinkRef;
			readonly linkDocument?: object;
			readonly groupPath?: ModelPath;
			readonly docRef: string;
			/** Snapshot of target document for exclude-mode drafting links. */
			readonly targetDocument?: object;
			/** Target document model id for exclude-mode drafting links. */
			readonly targetDocumentModelName?: string;
		}

		/**
		 * Fired after a link has been removed from the document graph — a structural-change
		 * notification consumers can observe via middleware/saga.
		 * @experimental
		 */
		export const linkDeleted = actionCreator<LinkDeletedPayload>("LINK_DELETED");
		/** Payload for {@link RelationshipEngineActions.Events.linkDeleted}. @experimental */
		export interface LinkDeletedPayload {
			readonly activityId: string;
			readonly linkId: string; // existing link id to delete
			readonly linkRef: RelationshipApi.LinkRef; // needed to know entities when updating UI selectors
			readonly linkDocument?: object;
		}

		/**
		 * Fired when the user confirms a document-model variant choice in the selection dialog
		 * (e.g. picking which model to create for a polymorphic relationship target). Dispatch
		 * this to drive the dialog-confirmation middleware forward with the user's choice.
		 * @experimental
		 */
		export const dialogConfirmed = actionCreator<DialogConfirmedPayload>("DIALOG_CONFIRMED");
		/** Payload for {@link RelationshipEngineActions.Events.dialogConfirmed}. @experimental */
		export interface DialogConfirmedPayload {
			readonly activityId: string;
			readonly selectedDocumentModelId: string;
		}

		/**
		 * Fired when the user dismisses a dialog (e.g. the variant-selection dialog) without
		 * confirming a choice. Dispatch this to clear the dialog state and abandon the in-progress
		 * flow that opened it.
		 * @experimental
		 */
		export const dialogClosed = actionCreator<DialogClosedPayload>("DIALOG_CLOSED");
		/** Payload for {@link RelationshipEngineActions.Events.dialogClosed}. @experimental */
		export interface DialogClosedPayload {
			readonly activityId: string;
		}

		/**
		 * Triggers the debounced dropdown data loading saga for a dropdown instance — dispatch
		 * this when the user types a search term or navigates to another results page, so the
		 * saga can fetch the matching candidates from the backend.
		 * @experimental
		 */
		export const loadDropdownData = actionCreator<LoadDropdownDataPayload>("LOAD_DROPDOWN_DATA");
		/** Payload for {@link RelationshipEngineActions.Events.loadDropdownData}. @experimental */
		export interface LoadDropdownDataPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly searchText?: string;
			readonly pageNumber?: number;
		}

		/**
		 * Fired when the user selects (or clears) an item in a dropdown component. Consuming
		 * applications observe this via middleware/saga to link the selected document, or to
		 * remove the current selection when `selectedDocRef` is `undefined`.
		 * @experimental
		 */
		export const dropdownItemSelected = actionCreator<DropdownItemSelectedPayload>("DROPDOWN_ITEM_SELECTED");
		/** Payload for {@link RelationshipEngineActions.Events.dropdownItemSelected}. @experimental */
		export interface DropdownItemSelectedPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly selectedDocRef: string | undefined;
		}

		/**
		 * Fired when the user requests to create and link a new document from a dropdown
		 * instance (e.g. clicking an "add new" action). Dispatch this to start the add-document
		 * flow handled by `onAddDocument` middleware.
		 * @experimental
		 */
		export const addDocumentRequested = actionCreator<AddDocumentRequestedPayload>("ADD_DOCUMENT_REQUESTED");
		/** Payload for {@link RelationshipEngineActions.Events.addDocumentRequested}. @experimental */
		export interface AddDocumentRequestedPayload {
			readonly activityId: string;
			readonly instanceId: string;
		}

		/**
		 * Fired when the user requests to edit the link document of an existing relationship
		 * selected in a dropdown instance. Dispatch this to start the edit flow that opens the
		 * link's own document (not either linked entity's document) in a modal, resolving the
		 * existing link via `targetDocRef`.
		 * @experimental
		 */
		export const editLinkDocumentRequested =
			actionCreator<EditLinkDocumentRequestedPayload>("EDIT_LINK_DOCUMENT_REQUESTED");
		/** Payload for {@link RelationshipEngineActions.Events.editLinkDocumentRequested}. @experimental */
		export interface EditLinkDocumentRequestedPayload {
			readonly activityId: string;
			readonly instanceId: string;
			readonly targetDocRef: string;
		}

		/**
		 * Fired when the user clicks a drafting row (a locally-created document not yet persisted in DS)
		 * in the link pane.
		 *
		 * Carries the same context as an OE `onRowClicked` event so `onLinkRowClickedMiddleware` can
		 * process it without needing to look up the document in DS data.
		 * @internal
		 */
		export const onDraftingRowClicked = actionCreator<OnDraftingRowClickedPayload>("ON_DRAFTING_ROW_CLICKED");
		/** @internal */
		export interface OnDraftingRowClickedPayload {
			readonly activityId: string;
			readonly documentId: string;
			readonly linkId?: string;
			readonly dataHolderDescriptor: Activity.DataHolderDescriptor;
			readonly customEvent?: string;
		}

		/**
		 * Fired when the user clicks a drafting-link row (a link-added entry rendered
		 * as a local row via the exclude-mode drafting path). No middleware/saga handles
		 * this event — it is emitted purely as a signal for downstream/custom consumers.
		 * @experimental
		 */
		export const onDraftingLinkClicked = actionCreator<OnDraftingLinkClickedPayload>("ON_DRAFTING_LINK_CLICKED");
		/** Payload for {@link RelationshipEngineActions.Events.onDraftingLinkClicked}. @experimental */
		export interface OnDraftingLinkClickedPayload {
			readonly activityId: string;
			readonly documentId: string;
			readonly linkId: string;
			readonly dataHolderDescriptor: Activity.DataHolderDescriptor;
			readonly customEvent?: string;
		}

		/**
		 * Fired when the user cancels the edit modal opened for a linked target document.
		 * Dispatch this to roll back the changelog checkpoint taken when the modal was opened,
		 * discarding any edits made while it was open.
		 * @experimental
		 */
		export const editModalCancelled = actionCreator<EditModalCancelledPayload>("EDIT_MODAL_CANCELLED");
		/** Payload for {@link RelationshipEngineActions.Events.editModalCancelled}. @experimental */
		export interface EditModalCancelledPayload {
			readonly activityId: string;
			readonly checkpointId: string;
		}

		/**
		 * Fired when the user confirms the edit modal opened for a linked target document.
		 * Dispatch this to commit the changelog checkpoint taken when the modal was opened,
		 * keeping the edits made while it was open.
		 * @experimental
		 */
		export const editModalConfirmed = actionCreator<EditModalConfirmedPayload>("EDIT_MODAL_CONFIRMED");
		/** Payload for {@link RelationshipEngineActions.Events.editModalConfirmed}. @experimental */
		export interface EditModalConfirmedPayload {
			readonly activityId: string;
			readonly checkpointId: string;
		}

		/** @internal */
		export const scdmComputation = actionCreator.async<ScdmComputation.Param, ScdmComputation.Result>(
			"SCDM_COMPUTATION"
		);
		/** @internal */
		export namespace ScdmComputation {
			export interface Param {
				readonly activityId: string;
			}
			export interface Result {}
		}
	}
}
