// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipUiModel } from "../../../models/index.js";
import { RelationshipEngineDataHolder } from "../../index.js";
import type { RelationshipEngineActions } from "../../index.js";

import { handleInitDataHolders } from "./initDataHolders.js";

interface TestInitDataHoldersPayload extends RelationshipEngineActions.Commands.InitDataHoldersPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const RELATIONSHIP_NAME = "TestRelationship";
const HOST_UI_MODEL_ID = "PersonContracts";
const HOST_INSTANCE_ID = "PersonContracts__TableList";
const NESTED_INSTANCE_ID = "PersonContracts__TableListEditModal";
const HOST_SELECTED_MODEL = "HostSelectedOverview";
const EDIT_SELECTED_MODEL = "EditSelectedOverview";
const EDIT_AVAILABLE_MODEL = "EditAvailableOverview";

describe("handleInitDataHolders — nested edit-modal data holders (gating/regression)", () => {
	test("host without editConfiguration seeds no nested holders", () => {
		const result = handleInitDataHolders(
			[],
			buildAction([buildHostInstance({ withEditConfiguration: false })], buildModelsInScene([HOST_SELECTED_MODEL]))
		);

		expect(result.some((holder) => holder.descriptor.instanceId === NESTED_INSTANCE_ID)).toBe(false);
	});

	test("non-TableList host carrying editConfiguration seeds no nested holders (gate suppresses hazardous seeding)", () => {
		const component: RelationshipUiModel.ComponentConfiguration = {
			componentType: "DualPaneSelection",
			selectedItemsOverviewModel: HOST_SELECTED_MODEL,
			availableItemsOverviewModel: EDIT_AVAILABLE_MODEL,
			editConfiguration: {
				selectedItemsOverviewModel: EDIT_SELECTED_MODEL,
				availableItemsOverviewModel: EDIT_AVAILABLE_MODEL
			}
		};
		const result = handleInitDataHolders(
			[],
			buildAction(
				[buildInstance(HOST_UI_MODEL_ID, component)],
				buildModelsInScene([HOST_SELECTED_MODEL, EDIT_SELECTED_MODEL, EDIT_AVAILABLE_MODEL])
			)
		);

		expect(result.some((holder) => holder.descriptor.instanceId?.includes("EditModal") ?? false)).toBe(false);
	});

	test("standalone DualPaneSelection instance is unaffected (regression guard)", () => {
		const instanceId = "Standalone__DualPaneSelection";
		const component: RelationshipUiModel.ComponentConfiguration = {
			componentType: "DualPaneSelection",
			selectedItemsOverviewModel: HOST_SELECTED_MODEL,
			availableItemsOverviewModel: EDIT_AVAILABLE_MODEL
		};
		const result = handleInitDataHolders(
			[],
			buildAction(
				[buildInstance("Standalone", component)],
				buildModelsInScene([HOST_SELECTED_MODEL, EDIT_AVAILABLE_MODEL])
			)
		);

		expect(result.filter((holder) => holder.descriptor.instanceId === instanceId)).toHaveLength(2);
		expect(result.some((holder) => holder.descriptor.instanceId?.includes("EditModal") ?? false)).toBe(false);
	});

	test.each([
		{ modelInScene: EDIT_AVAILABLE_MODEL, expectedKind: "available" },
		{ modelInScene: EDIT_SELECTED_MODEL, expectedKind: "selected" }
	])(
		"edit-configuration model missing from scene skips only that nested kind ($expectedKind stays)",
		({ modelInScene, expectedKind }) => {
			const result = handleInitDataHolders(
				[],
				buildAction(
					[buildHostInstance({ withEditConfiguration: true })],
					buildModelsInScene([HOST_SELECTED_MODEL, modelInScene])
				)
			);
			const nestedHolders = result.filter((holder) => holder.descriptor.instanceId === NESTED_INSTANCE_ID);

			expect(nestedHolders.map((h) => h.descriptor.type)).toEqual([expectedKind]);
		}
	);
});

describe("handleInitDataHolders — nested edit-modal data holders (seeding shape)", () => {
	test("host with editConfiguration + all three models in scene seeds nested selected/available holders carrying the edit-configuration models", () => {
		const result = handleInitDataHolders(
			[],
			buildAction(
				[buildHostInstance({ withEditConfiguration: true })],
				buildModelsInScene([HOST_SELECTED_MODEL, EDIT_SELECTED_MODEL, EDIT_AVAILABLE_MODEL])
			)
		);

		const nestedHolders = result.filter((holder) => holder.descriptor.instanceId === NESTED_INSTANCE_ID);

		expect(nestedHolders).toHaveLength(2);
		const nestedSelected = nestedHolders.find(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance);
		const nestedAvailable = nestedHolders.find(RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance);

		expect(nestedSelected).toBeDefined();
		expect(nestedAvailable).toBeDefined();
		expect(nestedSelected?.slices).toEqual(nestedAvailable?.slices);
		expect(nestedSelected?.slices.id).toBe(NESTED_INSTANCE_ID);

		const nestedComponent = nestedSelected?.slices.uiConfiguration.component;
		expect(nestedComponent?.selectedItemsOverviewModel).toBe(EDIT_SELECTED_MODEL);
		expect(nestedComponent?.availableItemsOverviewModel).toBe(EDIT_AVAILABLE_MODEL);
	});

	test("editConfiguration-only availableItemsOverviewModel seeds no available holder under the host's own instanceId", () => {
		const result = handleInitDataHolders(
			[],
			buildAction(
				[buildHostInstance({ withEditConfiguration: true })],
				buildModelsInScene([HOST_SELECTED_MODEL, EDIT_SELECTED_MODEL, EDIT_AVAILABLE_MODEL])
			)
		);
		const holderKinds = (id: string) =>
			result.filter((holder) => holder.descriptor.instanceId === id).map((h) => h.descriptor.type);

		expect(holderKinds(HOST_INSTANCE_ID)).toEqual(["selected"]);
		expect(holderKinds(NESTED_INSTANCE_ID)).toEqual(["selected", "available"]);
	});
});

function buildHostInstance(options: {
	withEditConfiguration: boolean;
}): RelationshipEngineActions.Commands.UiModelInstance {
	const component: RelationshipUiModel.ComponentConfiguration = {
		componentType: "TableList",
		selectedItemsOverviewModel: HOST_SELECTED_MODEL,
		editConfiguration: options.withEditConfiguration
			? { selectedItemsOverviewModel: EDIT_SELECTED_MODEL, availableItemsOverviewModel: EDIT_AVAILABLE_MODEL }
			: undefined
	};

	return buildInstance(HOST_UI_MODEL_ID, component);
}

function buildInstance(
	uiModelId: string,
	component: RelationshipUiModel.ComponentConfiguration
): RelationshipEngineActions.Commands.UiModelInstance {
	const relationshipModel: RelationshipModel = {
		header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
		content: {
			duplicatesAllowed: true,
			entityCharacteristics: [SOURCE_ROLE, TARGET_ROLE].map((role) => ({
				role,
				documentModel: "SomeDocumentModel",
				ordered: false,
				linkConstraints: { multiplicity: { unbounded: true } }
			}))
		}
	};

	return {
		uiModelId,
		sourceDocId: "doc-1",
		configuration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE, component },
		relationshipModel,
		formModelPath: null
	};
}

function buildModelsInScene(overviewModelIds: string[]): ReferencedModel.Instance[] {
	return overviewModelIds.map((id): ReferencedModel.Loaded => {
		const model: OverviewModel = {
			header: { id, modelType: "overview", modelVersion: "1" },
			content: { configuration: { enableFilter: false }, columns: [], rowActionGroup: {} }
		};

		return { loadingState: "loaded", model };
	});
}

function buildAction(
	instances: RelationshipEngineActions.Commands.UiModelInstance[],
	modelsInScene: ReferencedModel.Instance[]
): Action<TestInitDataHoldersPayload> {
	return {
		type: "RelationshipEngine/Command/INIT_DATA_HOLDERS",
		payload: {
			activityId: "child",
			instances,
			modelsInScene,
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};
}
