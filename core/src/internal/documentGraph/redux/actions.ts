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
