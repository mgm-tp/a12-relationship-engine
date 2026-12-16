// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Thrown when a required model cannot be found in the workspace, or — via `reason` — when it was
 * found but does not satisfy a required shape (e.g. the wrong `modelType`).
 */
export class ModelNotFoundError extends Error {
	readonly modelId: string;

	constructor(modelId: string, options?: { cause?: unknown; reason?: string }) {
		super(
			options?.reason === undefined ? `Model not found: ${modelId}` : `Model not found: ${modelId} (${options.reason})`,
			options
		);
		this.name = "ModelNotFoundError";
		this.modelId = modelId;
	}
}
