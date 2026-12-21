// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/core
 * @experimental
 */
import { type Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type DocRef } from "./utilityTypes.js";

/**
 * The Document Graph (DG) is the pure data structure and operations on it.
 *
 * - Change logging is supported through an interface, so that change information
 * can be stored outside of the DG.
 * - Data views like Composed Data Documents (Cdd) are supported by exporting relevant
 * data structures and operations (beyond Redux actions).
 */
export interface DocumentGraph {
	readonly documents: DgDocs;
	readonly links: DgLinks;
}

export interface DgDocs {
	readonly byDocRef: { [docRef: string]: DgDocument };
}

export type LoadingState = "missing" | "loading" | "loaded" | "error";

export type DgDocument =
	| {
			readonly docRef: DocRef;
			readonly document: GroupInstance;
			readonly documentModelName: string;
			readonly loadingState: "loaded";
	  }
	| {
			readonly docRef: DocRef;
			readonly loadingState: Exclude<LoadingState, "loaded">;
	  };

export interface DgLinksById {
	[id: string]: DgLinkInternal;
}

export interface DgLinks {
	readonly byId: DgLinksById;
	readonly linkIdsByDocId: { [docId: string]: string[] | undefined };
}

export interface DgLinkInternal {
	readonly linkRef: Relationship.LinkRef;
	readonly rank: number;
	readonly linkDocRef?: string | null;
}
