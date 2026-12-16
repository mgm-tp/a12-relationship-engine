// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentGraph } from "../../../../store/index.js";

import type { SeedScopeHop } from "./seedScope.js";

interface LinkSpec {
	readonly id: string;
	readonly relationship: string;
	readonly entities: ReadonlyArray<{ role: string; docRef: string }>;
	readonly linkDocRef?: string;
}

export function graphOf(links: readonly LinkSpec[]): DocumentGraph {
	const byId: Record<string, DocumentGraph.Link> = {};
	const linkIdsByDocId: Record<string, string[]> = {};

	for (const { id, relationship, entities, linkDocRef } of links) {
		byId[id] = {
			linkRef: { id, linkDescriptor: { relationshipModel: relationship, entities: [...entities] } },
			...(linkDocRef ? { linkDocRef } : {})
		};

		for (const { docRef } of entities) {
			linkIdsByDocId[docRef] = [...(linkIdsByDocId[docRef] ?? []), id];
		}
	}

	return { documents: { byDocRef: {} }, links: { byId, linkIdsByDocId }, changelogIndex: 0 };
}

export function hop(
	relationship: string,
	sourceRole: string,
	targetRole: string,
	children: SeedScopeHop[] = []
): SeedScopeHop {
	return { relationship, sourceRole, targetRole, children };
}
