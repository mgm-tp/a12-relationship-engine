// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/redux
 */
import { actionCreatorFactory as actionCreatorFactory } from "typescript-fsa";

import { type Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type ChangeLog, type DeepReadonly, type DocumentGraph, type ElementRef } from "../core/index.js";

const acf = actionCreatorFactory("dg");

interface AbstractPayload {
	readonly activityId: string;
}

//#region ===== DG =====

export const setDg = acf<SetDGPayload>("SET_DG");

export interface SetDGPayload extends AbstractPayload {
	readonly documentGraph: DeepReadonly<DocumentGraph>;
	readonly changeLog?: ChangeLog<DeepReadonly<DocumentGraph>>;
	readonly setDirty?: true;
}

export const mergeDG = acf<MergeDGPayload>("MERGE_DG");

export interface MergeDGPayload extends AbstractPayload {
	readonly documentGraph: DeepReadonly<DocumentGraph>;
}

//#endregion

//#region ===== Link =====

export const addLink = acf<AddLinkPayload>("ADD_LINK");

export interface AddLinkPayload extends AbstractPayload {
	readonly linkDescriptor: DeepReadonly<Relationship.LinkDescriptor>;
	readonly linkDoc?: DeepReadonly<GroupInstance>;
	readonly setDirty?: true;
}

export const removeLink = acf<RemoveLinkPayload>("REMOVE_LINK");

export interface RemoveLinkPayload extends AbstractPayload {
	readonly linkRef: Relationship.LinkRef;
	readonly setDirty?: true;
}

//#endregion

//#region ===== Document =====

export const addDocument = acf<AddDocumentPayload>("ADD_DOC");

export interface AddDocumentPayload extends AbstractPayload {
	elementRef: ElementRef;
	document: GroupInstance;
	documentModelName: string;
}

export const changeDocument = acf<ChangeDocumentPayload>("CHANGE_DOC");

export interface ChangeDocumentPayload extends AbstractPayload {
	elementRef: ElementRef;
	document: GroupInstance;
}

export const changeLinkDoc = acf<ChangeLinkDocPayload>("CHANGE_LINKDOC");

export type ChangeLinkDocPayload = AbstractPayload;

//#endregion

//#region ===== Transactions (using ChangeLog) =====

export const beginTransaction = acf<BeginTransactionPayload>("BEGIN_TRANSACTION");

export interface BeginTransactionPayload extends AbstractPayload {
	readonly id: string;
}

export const endTransaction = acf<EndTransactionPayload>("END_TRANSACTION");

export interface EndTransactionPayload extends AbstractPayload {
	readonly outcome: "commit" | "rollback";
	readonly setDirty?: true;
}

//#endregion
