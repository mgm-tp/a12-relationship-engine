// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { WorkspaceModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { forEachRelationshipBinding } from "./binding-configuration-scanner.js";

/**
 * Builds a global map of candidate overview IDs to relationship names.
 *
 * Scans form workspace headers captured during the initial workspace scan and
 * records every candidate overview model referenced by relationship bindings.
 */
export function buildGlobalCandidateRelationshipMap(
	workspaceForms: readonly WorkspaceModel[]
): ReadonlyMap<string, ReadonlySet<string>> {
	const relationshipMap = new Map<string, Set<string>>();

	forEachRelationshipBinding(workspaceForms, (binding) => {
		for (const component of binding.components) {
			for (const candidateModel of component.models?.filter((modelRef) => modelRef.use === "candidate") ?? []) {
				addRelationshipName(relationshipMap, candidateModel.name, binding.relationshipName);
			}
		}
	});

	return relationshipMap;
}

/**
 * Determines whether a candidate overview must be cloned for relationship-specific output.
 *
 * @param overviewId - The candidate overview model ID.
 * @param globalMap - The global candidate relationship map.
 * @returns true when at least two unique relationship names reference the overview.
 */
export function shouldCloneCandidate(overviewId: string, globalMap: ReadonlyMap<string, ReadonlySet<string>>): boolean {
	return (globalMap.get(overviewId)?.size ?? 0) >= 2;
}

function addRelationshipName(
	relationshipMap: Map<string, Set<string>>,
	overviewId: string,
	relationshipName: string
): void {
	const existingRelationships = relationshipMap.get(overviewId);

	if (existingRelationships) {
		existingRelationships.add(relationshipName);
	} else {
		relationshipMap.set(overviewId, new Set([relationshipName]));
	}
}
