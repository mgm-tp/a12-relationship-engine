// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MigrationStepContext } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import type { ExtractionState } from "../extraction-state.js";
import { getHeader } from "../model-accessors/header-accessors.js";
import { isOverviewModel } from "../model-accessors/type-guards.js";
import { ModelNotFoundError } from "../model-not-found-error.js";

import { remapAvailableOverviewRefs, resolveCandidateAvailableCloneId } from "./overview-migration-id-remapper.js";
import type { OverviewStructureResult } from "./types.js";
import type { OverviewStructureFinalRuM } from "./types.js";

/**
 * Collects overview IDs that currently exist for guarded keepModels remapping.
 *
 * Includes IDs tracked from P3 remapped overviews, both clone-map sources and
 * clone targets, and all overview IDs accumulated in extraction state.
 */
export function collectExistingOverviewIdsForRemap(
	overviewStructure: Pick<OverviewStructureResult, "remappedOverviews" | "cloneMap">,
	state: Pick<ExtractionState, "overviewModelIds">
): ReadonlySet<string> {
	const existingOverviewIds = new Set<string>();

	for (const overviewId of overviewStructure.remappedOverviews.keys()) {
		existingOverviewIds.add(overviewId);
	}

	for (const [sourceOverviewId, cloneOverviewId] of overviewStructure.cloneMap.entries()) {
		existingOverviewIds.add(sourceOverviewId);
		existingOverviewIds.add(cloneOverviewId);
	}

	for (const overviewId of state.overviewModelIds) {
		existingOverviewIds.add(overviewId);
	}

	return existingOverviewIds;
}

/**
 * Ensures a row-action target overview model is present in extraction state.
 *
 * In particular, base overview models that were not cloned in P3 are
 * not guaranteed to be in state yet. When encountered in row-action
 * migrations, they can be restored from migration context workspace and
 * added here so P4 decoration can apply actions.
 */
export function ensureOverviewInState(
	overviewId: string,
	state: ExtractionState,
	context: MigrationStepContext | undefined
): void {
	if (state.has(overviewId)) {
		return;
	}

	if (context === undefined) {
		throw new ModelNotFoundError(overviewId);
	}

	const workspaceModel = context.findModel(overviewId);

	if (workspaceModel === undefined) {
		throw new ModelNotFoundError(overviewId);
	}

	const resolvedModel = context.resolveModel(workspaceModel);

	if (resolvedModel === undefined) {
		throw new ModelNotFoundError(overviewId);
	}

	if (!isOverviewModel(resolvedModel)) {
		const resolvedModelType = getHeader(resolvedModel)?.modelType;

		throw new ModelNotFoundError(overviewId, {
			reason:
				resolvedModelType === undefined
					? `resolved to an unexpected shape, expected modelType "overview"`
					: `resolved as modelType "${resolvedModelType}", expected "overview"`
		});
	}

	state.put(resolvedModel);
	state.addOverviewModelId(overviewId);
}

/**
 * Remaps TableList edit selected-overview references to edit clones already produced in P3.
 */
export function remapTableListEditSelectedOverviewRefs(
	finalRuMs: readonly OverviewStructureFinalRuM[],
	cloneMap: ReadonlyMap<string, string>,
	state: ExtractionState
): void {
	for (const finalRuM of finalRuMs) {
		const component = finalRuM.rumModel.content.component;

		if (component.componentType !== "TableList") {
			continue;
		}

		const editSelectedOverviewId = component.editConfiguration?.selectedItemsOverviewModel;

		if (editSelectedOverviewId === undefined) {
			continue;
		}

		const editCloneId = cloneMap.get(editSelectedOverviewId);

		if (editCloneId === undefined) {
			continue;
		}

		state.draftRuM(finalRuM.rumModel.header.id, (draft) => {
			if (draft.content.component.editConfiguration !== undefined) {
				draft.content.component.editConfiguration.selectedItemsOverviewModel = editCloneId;
			}

			draft.header.modelReferences ??= [];

			if (!draft.header.modelReferences.some((ref) => ref.modelType === "overview" && ref.reference === editCloneId)) {
				draft.header.modelReferences.push({ purpose: "overview", modelType: "overview", reference: editCloneId });
			}
		});
	}
}

/**
 * Remaps non-keepModels candidate available-overview references to relationship-scoped clones.
 */
export function remapNonKeepModelsCandidateAvailableOverviewRefs(
	finalRuMs: readonly OverviewStructureFinalRuM[],
	overviewStructure: Pick<OverviewStructureResult, "multiContextRemap">,
	existingOverviewIds: ReadonlySet<string>,
	state: ExtractionState
): void {
	for (const finalRuM of finalRuMs) {
		const component = finalRuM.rumModel.content.component;

		if (component.componentType === "DropDownSelection") {
			continue;
		}

		const relationshipName = finalRuM.rumModel.content.relationshipName;
		const directAvailableCloneId = resolveCandidateAvailableCloneId(
			component.availableItemsOverviewModel,
			relationshipName,
			overviewStructure.multiContextRemap,
			existingOverviewIds
		);
		const editAvailableCloneId =
			component.componentType === "TableList"
				? resolveCandidateAvailableCloneId(
						component.editConfiguration?.availableItemsOverviewModel,
						relationshipName,
						overviewStructure.multiContextRemap,
						existingOverviewIds
					)
				: undefined;
		const availableRemaps = new Map<string, string>();

		if (component.availableItemsOverviewModel !== undefined && directAvailableCloneId !== undefined) {
			availableRemaps.set(component.availableItemsOverviewModel, directAvailableCloneId);
		}

		if (component.editConfiguration?.availableItemsOverviewModel !== undefined && editAvailableCloneId !== undefined) {
			availableRemaps.set(component.editConfiguration.availableItemsOverviewModel, editAvailableCloneId);
		}

		const protectedOverviewIds = new Set(
			[component.selectedItemsOverviewModel, component.editConfiguration?.selectedItemsOverviewModel].filter(
				(id): id is string => id !== undefined
			)
		);

		if (availableRemaps.size === 0) {
			continue;
		}

		state.draftRuM(finalRuM.rumModel.header.id, (draft) => {
			if (draft.content.component.availableItemsOverviewModel !== undefined) {
				draft.content.component.availableItemsOverviewModel =
					availableRemaps.get(draft.content.component.availableItemsOverviewModel) ??
					draft.content.component.availableItemsOverviewModel;
			}

			if (
				draft.content.component.componentType === "TableList" &&
				draft.content.component.editConfiguration !== undefined
			) {
				draft.content.component.editConfiguration.availableItemsOverviewModel =
					availableRemaps.get(draft.content.component.editConfiguration.availableItemsOverviewModel) ??
					draft.content.component.editConfiguration.availableItemsOverviewModel;
			}

			draft.header.modelReferences = remapAvailableOverviewRefs(
				draft.header.modelReferences ?? [],
				availableRemaps,
				protectedOverviewIds
			) as typeof draft.header.modelReferences;
		});
	}
}
