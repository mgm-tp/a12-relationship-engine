// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export { buildOverviewStructure } from "./main.js";
export type { OverviewStructureContext } from "./main.js";
export type {
	CloneOverviewModelOptions,
	CreateCleanClonesOptions,
	FieldPath,
	FieldPathSegment,
	OverviewContext,
	OverviewStructureResult,
	OverviewStructureFinalRuM,
	RelationshipBindingComponent,
	RelationshipBindingEntry,
	RelationshipBindingVisitor,
	RemapOverviewParams,
	RemapOverviewResult
} from "./types.js";
export { buildGlobalCandidateRelationshipMap } from "./global-candidate-relationship-map.js";
export {
	remapPageSizeMigrations,
	remapRowActionMigrations,
	remapRowActivationMigrations
} from "./overview-migration-id-remapper.js";
export {
	buildOverviewLabelRegistry,
	generateRegistryFallbackMigrations,
	remapOverviewLabelMigrations
} from "./overview-label-remap.js";
export {
	collectExistingOverviewIdsForRemap,
	ensureOverviewInState,
	remapNonKeepModelsCandidateAvailableOverviewRefs,
	remapTableListEditSelectedOverviewRefs
} from "./overview-state-populator.js";
