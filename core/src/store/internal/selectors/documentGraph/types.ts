// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
