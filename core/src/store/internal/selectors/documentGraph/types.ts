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

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/** @internal */
export interface CdmMeta {
	relationship: string;
	targetDocumentModel: string;
	sourceRole: string;
	targetRole: string;
}

/** @internal */
export interface RootDocumentContext {
	docRef: string;
	documentModel: DocumentModel;
	documentModelName: string;
}

/**
 * Result of resolving a link for a relationship boundary.
 * @internal
 */
export interface LinkResolution {
	docRef: string;
	linkDocRef?: string | null;
}

/** @internal */
export interface DocumentBoundary {
	pathIndex: number;
	groupName: string;
	relationshipMeta?: CdmMeta;
	documentModelName: string;
	isCdmNative: boolean;
	isField: boolean;
	/** True when this boundary represents a link document wrapper (LINKDOC_GROUPNAME). */
	isLinkDocument: boolean;
}

/**
 * The document identified for a given entity instance path — the return type of
 * `docRef` — along with its model and the path segment still remaining inside it.
 * @experimental
 */
export interface DocumentResult {
	/** Serialized EntityInstancePath within the target document, e.g. "/address[0]/street[0]" */
	readonly targetInstancePath: string;
	/** Name of the document model that governs the target document. */
	readonly documentModelName: string;
	/** Reference to the resolved target document. */
	readonly docRef: string;
}
