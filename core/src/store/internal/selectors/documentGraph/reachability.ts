// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentGraph } from "../../state.js";

/**
 * BFS through linkIdsByDocId to check if targetDocRef is reachable from rootDocRef.
 * @internal
 */
export function isReachableFromRoot(documentGraph: DocumentGraph, rootDocRef: string, targetDocRef: string): boolean {
	if (rootDocRef === targetDocRef) {
		return true;
	}

	const visited = new Set<string>();
	const queue = [rootDocRef];

	while (queue.length > 0) {
		const current = queue.shift();

		if (!current || visited.has(current)) {
			continue;
		}

		visited.add(current);

		const linkIds = documentGraph.links.linkIdsByDocId[current];

		if (!linkIds) {
			continue;
		}

		for (const linkId of linkIds) {
			const link = documentGraph.links.byId[linkId];

			if (!link) {
				continue;
			}

			for (const entity of link.linkRef.linkDescriptor.entities) {
				if (entity.docRef && !visited.has(entity.docRef)) {
					if (entity.docRef === targetDocRef) {
						return true;
					}

					queue.push(entity.docRef);
				}
			}
		}
	}

	return false;
}
