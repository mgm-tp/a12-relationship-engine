// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ReferencedModel, isActivityActionWithModelsInScenePayload } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import { isOverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { applyChange } from "../documentGraph/applyChange.js";
import { ParentLinkDescriptor } from "../parentLinkDescriptor.js";
import type { Changelog } from "../state.js";
import { serializeInstanceId, serializeNestedInstanceId } from "../utils/instanceId.js";
import { nextDraftingLinkId } from "../utils/linkIdAndDocRef.js";
import { toEditModalComponent } from "../utils/toEditModalComponent.js";

/**
 * Knowingly impure: allocating an inherited-link id via `nextDraftingLinkId` advances a
 * module-level counter as a side effect of this "pure-looking" reducer handler.
 * @internal
 */
export function handleInitDataHolders(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.InitDataHoldersPayload>,
	defaultDataHolder?: Activity.DataHolder
) {
	if (!isActivityActionWithModelsInScenePayload(action.payload)) {
		return dataHolders;
	}

	const result: Activity.DataHolder[] = [...(dataHolders ?? [])];
	const { instances, modelsInScene, modelGraph } = action.payload;
	const changelogDataHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
		descriptor: { feature: "relationship", type: "changelog" },
		data: { changes: [], checkpoints: [] },
		loadingState: "without",
		dirty: false,
		savingState: "not_saved",
		slices: {}
	};

	const activityDescriptor = defaultDataHolder?.descriptor;
	const targetDocRef = activityDescriptor?.instance;

	if (targetDocRef !== undefined && ParentLinkDescriptor.isAssignableFrom(activityDescriptor)) {
		const { parentInstance, parentRelationshipName, parentRelationshipRole, predecessor } = activityDescriptor;

		const relationshipModel = modelGraph.relationshipModels.find((m) => m.header.id === parentRelationshipName);
		const targetRole = relationshipModel?.content.entityCharacteristics.find(
			(ec) => ec.role !== parentRelationshipRole
		)?.role;

		if (relationshipModel && targetRole) {
			const linkId = nextDraftingLinkId(parentRelationshipName);
			const linkAdded: Changelog.LinkAdded = {
				kind: "linkAdded",
				linkId,
				linkRef: {
					id: linkId,
					linkDescriptor: {
						relationshipModel: parentRelationshipName,
						entities: [
							{ role: parentRelationshipRole, docRef: parentInstance },
							{ role: targetRole, docRef: targetDocRef }
						],
						predecessorLinkRef: predecessor
					}
				},
				inherited: true
			};
			changelogDataHolder.data = {
				changes: [linkAdded],
				checkpoints: []
			};
		}
	}

	result.push(changelogDataHolder);

	const initialDg: RelationshipEngineDataHolder.DocumentGraphDataHolder["data"] = {
		documents: { byDocRef: {} },
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
	const dg =
		changelogDataHolder.data.changes.length > 0
			? changelogDataHolder.data.changes.reduce(
					(acc, change) => applyChange(acc, change, modelsInScene, modelGraph),
					initialDg
				)
			: initialDg;

	const documentGraphDataHolder: RelationshipEngineDataHolder.DocumentGraphDataHolder = {
		descriptor: { feature: "relationship", type: "document_graph" },
		data: dg,
		loadingState: "missing",
		dirty: false,
		savingState: "not_saved",
		// This property will directly be set after the document is loaded, so it is safe to have a hard type casting here.
		slices: { preProcessed: false } as RelationshipEngineDataHolder.DocumentGraphDataHolder["slices"]
	};
	result.push(documentGraphDataHolder);

	return [...result, ...instances.flatMap((instance) => convertToDataHolders(instance, modelsInScene))];
}

function convertToDataHolders(
	instance: RelationshipEngineActions.Commands.UiModelInstance,
	modelsInScene: ReferencedModel.Instance[]
): Activity.DataHolder[] {
	const { uiModelId, configuration, relationshipModel, formModelPath } = instance;

	if (relationshipModel === undefined) {
		throw new Error(`Unknown relationship model specified: ${configuration.relationshipName}`);
	}

	const sourceEntityCharacteristic = relationshipModel.content.entityCharacteristics.find(
		({ role }) => role !== configuration.targetRole
	);

	if (sourceEntityCharacteristic === undefined) {
		throw new Error(`Unknown source for specified target role: ${configuration.targetRole}`);
	}

	const componentConfig = configuration.component;

	if (!componentConfig) {
		throw new Error(`No component specified in Relationship UI config "${uiModelId}"`);
	}

	const result: Activity.DataHolder[] = [];
	const instanceId = serializeInstanceId(uiModelId, componentConfig.componentType);

	const buildOverviewSlices = (): RelationshipEngineDataHolder.Slices => {
		// It is possible to modify the initial uiState of the embedded Overview instance here.
		return {
			id: instanceId,
			uiConfiguration: configuration,
			sourceEntity: {
				docRef: null,
				role: sourceEntityCharacteristic.role
			},
			formModelPath
		};
	};

	if (hasLoadedOverviewModel(modelsInScene, componentConfig.selectedItemsOverviewModel)) {
		result.push(buildItemsDataHolder("selected", instanceId, buildOverviewSlices()));
	}

	if (hasLoadedOverviewModel(modelsInScene, componentConfig.availableItemsOverviewModel)) {
		result.push(buildItemsDataHolder("available", instanceId, buildOverviewSlices()));
	}

	const nestedComponent =
		componentConfig.componentType === "TableList" ? toEditModalComponent(componentConfig) : undefined;

	if (nestedComponent) {
		const nestedInstanceId = serializeNestedInstanceId(instanceId);
		const buildNestedOverviewSlices = (): RelationshipEngineDataHolder.Slices => ({
			id: nestedInstanceId,
			uiConfiguration: { ...configuration, component: nestedComponent },
			sourceEntity: { docRef: null, role: sourceEntityCharacteristic.role },
			formModelPath
		});

		if (hasLoadedOverviewModel(modelsInScene, nestedComponent.selectedItemsOverviewModel)) {
			result.push(buildItemsDataHolder("selected", nestedInstanceId, buildNestedOverviewSlices()));
		}

		if (hasLoadedOverviewModel(modelsInScene, nestedComponent.availableItemsOverviewModel)) {
			result.push(buildItemsDataHolder("available", nestedInstanceId, buildNestedOverviewSlices()));
		}
	}

	// Create dropdown selection data holder if availableItemsQueryModel is specified
	if (componentConfig.componentType === "DropDownSelection" && componentConfig.availableItemsQueryModel) {
		const dropdownDataHolder: RelationshipEngineDataHolder.DropdownSelectionDataHolder = {
			descriptor: RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
			data: {
				availableItems: [],
				availableItemsFullCount: 0,
				selectedItem: undefined,
				links: []
			},
			slices: {
				id: instanceId,
				uiConfiguration: configuration,
				availableItemsQueryModel: componentConfig.availableItemsQueryModel,
				selectedItemQueryModel: componentConfig.selectedItemQueryModel ?? "",
				elementRef: componentConfig.elementRef ?? "id",
				sourceEntity: { docRef: null, role: sourceEntityCharacteristic.role },
				searchText: undefined,
				pageNumber: 0,
				isLoading: false
			},
			dirty: false,
			loadingState: "loading",
			savingState: "not_saved"
		};
		result.push(dropdownDataHolder);
	}

	return result;
}

function hasLoadedOverviewModel(modelsInScene: ReferencedModel.Instance[], modelName: string | undefined): boolean {
	if (modelName === undefined) {
		return false;
	}

	return modelsInScene.some(
		(model) => ReferencedModel.isLoaded(model) && model.model.header.id === modelName && isOverviewModel(model.model)
	);
}

type ItemsDataHolder =
	| RelationshipEngineDataHolder.SelectedItemsDataHolder
	| RelationshipEngineDataHolder.AvailableItemsDataHolder;

function buildItemsDataHolder(
	kind: "selected" | "available",
	instanceId: string,
	slices: RelationshipEngineDataHolder.Slices
): ItemsDataHolder {
	if (kind === "selected") {
		return {
			descriptor: { type: "selected", feature: "relationship", instanceId },
			data: {} as RelationshipEngineDataHolder.SelectedItemsDataHolder["data"],
			dirty: false,
			busy: true,
			loadingState: "loading",
			savingState: "not_saved",
			slices
		};
	}

	return {
		descriptor: { type: "available", feature: "relationship", instanceId },
		data: {} as RelationshipEngineDataHolder.AvailableItemsDataHolder["data"],
		dirty: false,
		busy: true,
		loadingState: "loading",
		savingState: "not_saved",
		slices
	};
}
