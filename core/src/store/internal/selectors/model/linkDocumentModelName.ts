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
