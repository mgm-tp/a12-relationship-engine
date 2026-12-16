// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { LinkChangeAccumulator } from "./linkAccumulatorState.js";
import { foldLinkAccumulatorState } from "./linkAccumulatorState.js";

/** @internal */
export function computeRetractedLinkOwnDocumentDocRefs(
	linkAccumulatorByIdentifierMap: Map<string, LinkChangeAccumulator>
): ReadonlySet<string> {
	const netDeletedLinkDocRefs = new Set<string>();

	for (const accumulator of linkAccumulatorByIdentifierMap.values()) {
		const finalState = foldLinkAccumulatorState(accumulator);

		if (finalState.kind === "deleted" && finalState.entry.change.linkDocRef !== undefined) {
			netDeletedLinkDocRefs.add(finalState.entry.change.linkDocRef);
		}
	}

	return netDeletedLinkDocRefs;
}
