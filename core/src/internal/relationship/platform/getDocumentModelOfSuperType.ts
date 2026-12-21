// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

/**
 * Returns the document model for the superType of given `dmName`, if exists.
 *
 * 1. Lookup supertype via modelgraph
 * 2. If one exists:
 *    a. and the model is loaded, return it
 *    b. otherwise: recurse (supertype might also be a subtype)
 * 3. No supertype exists, return undefined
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
