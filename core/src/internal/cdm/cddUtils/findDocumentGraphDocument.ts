// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertCondition } from "../../shared/assertion.js";
import { type DocumentGraph } from "../../documentGraph/core/documentGraph.js";
import { type DeepReadonly } from "../../documentGraph/core/utilityTypes.js";

/** @internal */
export function findDocumentGraphDocument(
	documentGraph: DeepReadonly<DocumentGraph>,
	elementRef: string
): GroupInstance {
	const dgLink = documentGraph.links.byId[elementRef];

	const dgDoc =
		dgLink && dgLink.linkDocRef
			? documentGraph.documents.byDocRef[dgLink.linkDocRef]
			: documentGraph.documents.byDocRef[elementRef];
	assertCondition(dgDoc.loadingState === "loaded", "Expected changed document to be loaded");

	return dgDoc.document;
}
