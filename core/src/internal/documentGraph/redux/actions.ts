// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
/**
 * @packageDocumentation
 * @module documentGraph/redux
 */

import { actionCreatorFactory } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { ChangeLog, ElementRef, DeepReadonly, DocumentGraph } from "../core/index.js";

const acf = actionCreatorFactory("dg");

interface AbstractPayload {
	readonly activityId: string;
}

//#region ===== DG =====

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const setDg = acf<SetDGPayload>("SET_DG");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface SetDGPayload extends AbstractPayload {
	readonly documentGraph: DeepReadonly<DocumentGraph>;
	readonly changeLog?: ChangeLog<DeepReadonly<DocumentGraph>>;
	readonly setDirty?: true;
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const mergeDG = acf<MergeDGPayload>("MERGE_DG");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface MergeDGPayload extends AbstractPayload {
	readonly documentGraph: DeepReadonly<DocumentGraph>;
}

//#endregion

//#region ===== Link =====

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const addLink = acf<AddLinkPayload>("ADD_LINK");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface AddLinkPayload extends AbstractPayload {
	readonly linkDescriptor: DeepReadonly<Relationship.LinkDescriptor>;
	readonly linkDoc?: DeepReadonly<GroupInstance>;
	readonly setDirty?: true;
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const removeLink = acf<RemoveLinkPayload>("REMOVE_LINK");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface RemoveLinkPayload extends AbstractPayload {
	readonly linkRef: Relationship.LinkRef;
	readonly setDirty?: true;
}

//#endregion

//#region ===== Document =====

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const addDocument = acf<AddDocumentPayload>("ADD_DOC");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface AddDocumentPayload extends AbstractPayload {
	elementRef: ElementRef;
	document: GroupInstance;
	documentModelName: string;
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const changeDocument = acf<ChangeDocumentPayload>("CHANGE_DOC");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface ChangeDocumentPayload extends AbstractPayload {
	elementRef: ElementRef;
	document: GroupInstance;
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const changeLinkDoc = acf<ChangeLinkDocPayload>("CHANGE_LINKDOC");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type ChangeLinkDocPayload = AbstractPayload;

//#endregion

//#region ===== Transactions (using ChangeLog) =====

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const beginTransaction = acf<BeginTransactionPayload>("BEGIN_TRANSACTION");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface BeginTransactionPayload extends AbstractPayload {
	readonly id: string;
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const endTransaction = acf<EndTransactionPayload>("END_TRANSACTION");

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface EndTransactionPayload extends AbstractPayload {
	readonly outcome: "commit" | "rollback";
	readonly setDirty?: true;
}

//#endregion
