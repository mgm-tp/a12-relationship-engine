// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Lens } from "@com.mgmtp.a12.client/client-core";

import type { DocumentGraph } from "../../state.js";

import { atKey, compose } from "./lensUtils.js";

/** @internal */
export const byDocRefLens: Lens<DocumentGraph, Record<string, DocumentGraph.Document>> = {
	get: (graph) => graph.documents.byDocRef,
	set: (newByDocRef) => (graph) => ({
		...graph,
		documents: { ...graph.documents, byDocRef: newByDocRef }
	})
};

/** @internal */
export const byIdLens: Lens<DocumentGraph, DocumentGraph.LinksById> = {
	get: (graph) => graph.links.byId,
	set: (newById) => (graph) => ({
		...graph,
		links: { ...graph.links, byId: newById }
	})
};

/** @internal */
export const linkIdsByDocIdLens: Lens<DocumentGraph, { [docId: string]: string[] | undefined }> = {
	get: (graph) => graph.links.linkIdsByDocId,
	set: (newLinkIdsByDocId) => (graph) => ({
		...graph,
		links: { ...graph.links, linkIdsByDocId: newLinkIdsByDocId }
	})
};

/** @internal */
export function documentLens(docRef: string): Lens<DocumentGraph, DocumentGraph.Document | undefined> {
	return compose(byDocRefLens, atKey<DocumentGraph.Document | undefined>(docRef, undefined));
}

/** @internal */
export function linkLens(linkId: string): Lens<DocumentGraph, DocumentGraph.Link | undefined> {
	return compose(byIdLens, atKey<DocumentGraph.Link | undefined>(linkId, undefined));
}

/** @internal */
export function linkIdsForDocLens(docRef: string): Lens<DocumentGraph, string[] | undefined> {
	return compose(linkIdsByDocIdLens, atKey<string[] | undefined>(docRef, undefined));
}
