// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import { DocumentGraphSelectors } from "../../selectors/documentGraph.js";

/** Must be called before the deleting changelog entry is written, since the Document Graph node is pruned once that entry is applied. */
export function* captureLinkDocRef(activityId: string, linkId: string): SagaGenerator<string | undefined> {
	const documentGraph = yield* select(DocumentGraphSelectors.documentGraph(activityId));

	return documentGraph?.links.byId[linkId]?.linkDocRef ?? undefined;
}
