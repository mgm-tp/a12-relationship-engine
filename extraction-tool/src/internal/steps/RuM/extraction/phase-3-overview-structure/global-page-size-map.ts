// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { WorkspaceModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { forEachRelationshipBinding } from "./binding-configuration-scanner.js";

/**
 * Builds a global map of candidate overview IDs to their page sizes.
 *
 * The map only records the highest page size seen for each overview, using
 * the GAP-5 "warn + use max" strategy.
 */
export function buildGlobalCandidatePageSizeMap(
	workspaceModels: readonly WorkspaceModel[]
): ReadonlyMap<string, number> {
	const pageSizeMap = new Map<string, number>();

	forEachRelationshipBinding(workspaceModels, (binding) => {
		for (const component of binding.components) {
			const size = component.candidatePageSize;

			if (typeof size !== "number" || size <= 0) {
				continue;
			}

			const candidateModels = component.models?.filter((modelRef) => modelRef.use === "candidate") ?? [];

			for (const candidateModel of candidateModels) {
				const existingSize = pageSizeMap.get(candidateModel.name);

				if (existingSize === undefined || size > existingSize) {
					pageSizeMap.set(candidateModel.name, size);
				}
			}
		}
	});

	return pageSizeMap;
}
