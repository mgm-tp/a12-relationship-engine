// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/** Model families with copied upstream model artifacts. */
export type ResolvedModelType = "form" | "overview";

/** Metadata for model artifacts copied from upstream model-migration packages. */
export interface ResolvedModelVersionMetadata {
	readonly modelType: ResolvedModelType;
	readonly entryName: string;
	readonly packageName: string;
	readonly stepsPath: string;
	readonly versionRange: string;
	readonly version: string;
	readonly selectedVersionFolder: string;
	readonly copiedFiles: readonly string[];
}

/** Resolved model versions selected by tools/copy-models.ts. */
export const RESOLVED_MODEL_VERSIONS = {
	overview: {
		modelType: "overview",
		entryName: "OverviewModel",
		packageName: "@com.mgmtp.a12.overviewengine/overviewengine-model-migration",
		stepsPath: "src/internal/steps",
		versionRange: ">=39.0.0-pre.5",
		version: "39.2.0",
		selectedVersionFolder: "version-39.2.0",
		copiedFiles: ["overview-model.ts"]
	},
	form: {
		modelType: "form",
		entryName: "FormModel",
		packageName: "@com.mgmtp.a12.formengine/formengine-model-migration",
		stepsPath: "src/main/steps",
		versionRange: ">=37.5.0",
		version: "39.3.0",
		selectedVersionFolder: "version-39.3.0",
		copiedFiles: ["form-model.ts"]
	}
} as const satisfies Record<ResolvedModelType, ResolvedModelVersionMetadata>;

/** Resolved form-model version selected by tools/copy-models.ts. */
export const FORM_MODEL_VERSION = RESOLVED_MODEL_VERSIONS.form.version;

/** Resolved overview-model version selected by tools/copy-models.ts. */
export const OVERVIEW_MODEL_VERSION = RESOLVED_MODEL_VERSIONS.overview.version;
