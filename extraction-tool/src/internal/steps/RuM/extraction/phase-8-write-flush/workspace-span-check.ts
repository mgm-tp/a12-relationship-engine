// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { WorkspaceModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { hasBindingAnnotation } from "../model-accessors/type-guards.js";

/** Checks whether extraction-eligible form models span multiple workspace directories. */
export function doFormModelsSpanMultipleDirs(workspaceModels: readonly WorkspaceModel[]): boolean {
	const dirs = new Set<string>();

	for (const model of workspaceModels) {
		if (model.header.modelType !== "form") {
			continue;
		}

		if (!hasBindingAnnotation(model.header)) {
			continue;
		}

		const lastSlash = model.path.lastIndexOf("/");
		const dir = lastSlash >= 0 ? model.path.slice(0, lastSlash) : "";

		dirs.add(dir);

		if (dirs.size >= 2) {
			return true;
		}
	}

	return false;
}

const spanCache = new WeakMap<readonly WorkspaceModel[], boolean>();

/** Memoized wrapper for {@link doFormModelsSpanMultipleDirs}, cached by array reference. */
export function getOrComputeWorkspaceFormSpan(workspaceModels: readonly WorkspaceModel[]): boolean {
	const cached = spanCache.get(workspaceModels);

	if (cached !== undefined) {
		return cached;
	}

	const result = doFormModelsSpanMultipleDirs(workspaceModels);

	spanCache.set(workspaceModels, result);

	return result;
}
