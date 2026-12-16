// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Selector, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { getLinkDocumentModelNameFromGraph } from "../../documentGraph/changes/shared/getLinkDocumentModelNameFromGraph.js";
import { createSelector } from "../selector.js";

/**
 * Resolves the link document model declared by the relationship model in the static model
 * configuration (`ModelGraph.relationshipModels[].content.linkDocumentModel`). This does **not**
 * reflect the model name of an already-loaded link document — for that, an already-loaded node
 * can diverge from the static declaration (see the implementation note below).
 * @experimental
 */
export function linkDocumentModelName(relationshipModelId: string): Selector<string | undefined> {
	return (state) => linkDocumentModelNameReselect(state, relationshipModelId);
}

// User-accepted decision: this selector deliberately no longer consults the live Document Graph
// node's model name, which `internal-changelog-document-graph.adoc:38` documents as "authoritative"
// and able to "override" the static config. See PLAN-round22.md's recorded accepted risk.
const linkDocumentModelNameReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.modelGraph()(state),
		(_state: object, relationshipModelId: string) => relationshipModelId
	],
	(modelGraph, relationshipModelId): string | undefined =>
		getLinkDocumentModelNameFromGraph(relationshipModelId, modelGraph)
);
