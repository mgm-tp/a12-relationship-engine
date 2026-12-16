// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Header } from "@com.mgmtp.a12.base/base-model-api";

import { hasModelHeader } from "./header-accessors.js";

interface HeaderBasedWorkspaceModel {
	readonly header: Header;
}

/**
 * Resolves a required workspace model by ID and throws when missing.
 */
export function requireWorkspaceModel(
	modelId: string,
	resolveModel: (modelId: string) => object | undefined
): HeaderBasedWorkspaceModel {
	const model = resolveModel(modelId);

	if (model === undefined) {
		throw new Error(`Invalid workspace! Cannot found ${modelId}`);
	}

	if (!hasModelHeader(model)) {
		throw new Error(`Invalid workspace! Invalid model ${modelId}`);
	}

	return model;
}
