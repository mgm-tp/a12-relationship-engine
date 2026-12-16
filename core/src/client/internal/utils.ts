// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelGraph, QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

/* @internal */
export function getLink(links: QueryJsonRpc2Response.Link[], linkId: string): QueryJsonRpc2Response.Link | undefined {
	return links.find((link) => link.linkId === linkId && link.type === "LINK");
}

/* @internal */
export function getModelName(docRef: string | undefined | null): string {
	return docRef?.split("/")[0] ?? "";
}

/* @internal */
export function isValidLink(link: QueryJsonRpc2Response.Link): link is QueryJsonRpc2Response.Link {
	return (
		link &&
		!!link.linkId &&
		!!link.relationshipModel &&
		!!link.sourceRole &&
		!!link.sourceDocRef &&
		!!link.targetRole &&
		!!link.targetDocRef
	);
}

/**
 * Returns the document model for the nearest loaded supertype of `dmName`, recursing up the
 * model graph until one is found or none exists.
 *
 * @internal
 */
export function getDocumentModelOfSuperType(
	modelProvider: (id: string) => DocumentModel | undefined,
	modelGraph: ModelGraph,
	dmName: string
): DocumentModel | undefined {
	const superType = modelGraph.documentModels.find((dm) => dm.subTypes?.includes(dmName));

	return superType
		? (modelProvider(superType.modelId) ?? getDocumentModelOfSuperType(modelProvider, modelGraph, superType.modelId))
		: undefined;
}
