// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import * as TypeMoq from "typemoq";
import { test, expect, describe, vi, afterEach } from "vitest";

import {
	type Activity,
	type ActivityMap,
	type DataProvider,
	type ReferencedModel,
	Activity as ActivityApi,
	ActivityActions,
	type ActivityActionWithModelsInScenePayload,
	ModelSelectors
} from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { EnumeratedStringDataHolder } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { LoadSubDocumentGraphPayload } from "./load/LoadSubDocumentGraphHandler.js";
import { createRelationshipEngineDataProvider } from "./RelationshipEngineDataProvider.js";
import { SaveHandler } from "./save/SaveHandler.js";

function createActivity(props: Partial<Activity> & { readonly id: string }): Activity {
	const descriptor = props.descriptor ?? { model: "CRUD" };

	return {
		id: props.id,
		descriptor,
		activationTimestamp: props.activationTimestamp ?? 0,
		dataHolders: props.dataHolders ?? [
			{
				descriptor,
				data: {},
				loadingState: "loaded",
				savingState: "not_saved",
				dirty: false,
				busy: false,
				slices: {}
			}
		],
		initiatingActivityId: props.initiatingActivityId,
		cancelConfirmationRequired: props.cancelConfirmationRequired,
		lock: props.lock
	};
}

function setupActivityMap(activities: Activity[]): ActivityMap {
	return activities.reduce((activityMap, activity) => ({ ...activityMap, [activity.id]: activity }), {});
}

describe("RelationshipEngineDataProvider.canHandle", () => {
	const provider = createRelationshipEngineDataProvider();

	test.each([
		{
			label: "selected items",
			descriptor: { type: "selected", feature: "relationship", instanceId: "i1" }
		},
		{
			label: "available items",
			descriptor: { type: "available", feature: "relationship", instanceId: "i1" }
		},
		{ label: "changelog", descriptor: { type: "changelog", feature: "relationship" } },
		{ label: "document graph", descriptor: { type: "document_graph", feature: "relationship" } },
		{
			label: "dropdown selection",
			descriptor: { type: "dropdown_selection", feature: "relationship", instanceId: "i1" }
		}
	])("claims the $label holder on the own-RuM path", ({ descriptor }) => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ dataHolder: dataHolderWithDescriptor(descriptor) }
		);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("claims the activity's default holder on the own-RuM path", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const defaultHolder = ActivityApi.findDefaultDataHolder(child);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ dataHolder: defaultHolder }
		);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("declines a holder that is neither a Relationship Engine holder nor the activity's default holder", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ dataHolder: dataHolderWithDescriptor({ model: "SomeOtherModel" }) }
		);

		expect(provider.canHandle(config)).toBe(false);
	});

	test("declines a real overview-engine EnumeratedStringDataHolder on an otherwise claiming scenario", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ dataHolder: dataHolderWithDescriptor(EnumeratedStringDataHolder.createDescriptor("/city")) }
		);

		expect(provider.canHandle(config)).toBe(false);
	});

	test("claims a real overview-engine EnumeratedStringDataHolder on save — the leftover filter holder fix", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ operation: "save", dataHolder: dataHolderWithDescriptor(EnumeratedStringDataHolder.createDescriptor("/city")) }
		);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("declines an unrecognized foreign holder on save — RE only claims holders it positively recognizes", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ operation: "save", dataHolder: dataHolderWithDescriptor({ model: "SomeOtherModel" }) }
		);

		expect(provider.canHandle(config)).toBe(false);
	});

	test("declines a real overview-engine EnumeratedStringDataHolder on delete — save-only scoping", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(
			child.id,
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{
				operation: "delete",
				dataHolder: dataHolderWithDescriptor(EnumeratedStringDataHolder.createDescriptor("/city"))
			}
		);

		expect(provider.canHandle(config)).toBe(false);
	});

	test("claims any holder when the activity is not yet in the activity map", () => {
		const activities = setupActivityMap([]);
		const config = mockCanHandleConfig(
			"missing-activity",
			activities,
			[directFormModelRef(), transitiveRelationshipUiModelRef()],
			{ dataHolder: dataHolderWithDescriptor({ model: "SomeOtherModel" }) }
		);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("claims via the subtreeFetches route when the holder is the activity's default holder", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockSubtreeFetchesConfig(child.id, activities, ActivityApi.findDefaultDataHolder(child));

		expect(provider.canHandle(config)).toBe(true);
	});

	test("declines via the subtreeFetches route when the holder is neither a Relationship Engine holder nor the activity's default holder", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockSubtreeFetchesConfig(
			child.id,
			activities,
			dataHolderWithDescriptor(EnumeratedStringDataHolder.createDescriptor("/city"))
		);

		expect(provider.canHandle(config)).toBe(false);
	});

	function mockSubtreeFetchesConfig(
		activityId: string,
		activities: ActivityMap,
		dataHolder: Activity.DataHolder | undefined
	): DataProvider.CanHandleConfig {
		if (!dataHolder) {
			throw new Error("mockSubtreeFetchesConfig: activity has no default data holder; pass `dataHolder` explicitly.");
		}

		const payload: LoadSubDocumentGraphPayload & { readonly activityId: string } = {
			activityId,
			subtreeFetches: []
		};
		const action = ActivityActions.loadData(payload);

		const canHandleConfig = TypeMoq.Mock.ofType<DataProvider.CanHandleConfig>();
		canHandleConfig.setup((x) => x.activityId).returns(() => activityId);
		canHandleConfig.setup((x) => x.activities).returns(() => activities);
		canHandleConfig.setup((x) => x.dataHolder).returns(() => dataHolder);
		canHandleConfig.setup((x) => x.operation).returns(() => "load");
		canHandleConfig.setup((x) => x.action).returns(() => action);

		return canHandleConfig.object;
	}

	function directFormModelRef(): ReferencedModel.NotLoaded {
		return { loadingState: "notLoaded", direct: true, model: { modelType: "form", name: "ChildForm" } };
	}

	function transitiveRelationshipUiModelRef(): ReferencedModel.NotLoaded {
		return { loadingState: "notLoaded", model: { modelType: "relationship-ui", name: "SomeUiModel" } };
	}

	function dataHolderWithDescriptor(descriptor: Activity.DataHolderDescriptor): Activity.DataHolder {
		return {
			descriptor,
			data: {},
			loadingState: "loaded",
			savingState: "not_saved",
			dirty: false,
			busy: false,
			slices: {}
		};
	}

	function mockCanHandleConfig(
		activityId: string,
		activities: ActivityMap,
		modelsInScene: ReferencedModel.Instance[],
		{ operation = "load", dataHolder }: { operation?: DataProvider.Operation; dataHolder?: Activity.DataHolder } = {}
	): DataProvider.CanHandleConfig {
		const effectiveDataHolder = dataHolder ?? ActivityApi.findDefaultDataHolder(activities[activityId]);

		if (!effectiveDataHolder) {
			throw new Error("mockCanHandleConfig: activity has no default data holder; pass `dataHolder` explicitly.");
		}

		const modelGraph: ModelGraph = { documentModels: [], relationshipModels: [], composeDocumentModels: [] };
		const action: { type: string; payload: ActivityActionWithModelsInScenePayload } = {
			type: "TEST/loadDataWithModelsInScene",
			payload: { activityId, modelsInScene, modelGraph }
		};

		const canHandleConfig = TypeMoq.Mock.ofType<DataProvider.CanHandleConfig>();
		canHandleConfig.setup((x) => x.activityId).returns(() => activityId);
		canHandleConfig.setup((x) => x.activities).returns(() => activities);
		canHandleConfig.setup((x) => x.dataHolder).returns(() => effectiveDataHolder);
		canHandleConfig.setup((x) => x.operation).returns(() => operation);
		canHandleConfig.setup((x) => x.action).returns(() => action);

		return canHandleConfig.object;
	}
});

describe("RelationshipEngineDataProvider.provideData — claimed foreign holder on save", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("dispatches only the saving-done signal, with no merge, persist or reloadData", async () => {
		vi.spyOn(ModelSelectors, "allLoadedModelsInScene").mockReturnValue(() => []);
		const saveHandlerHandleSpy = vi.spyOn(SaveHandler.prototype, "handle");

		const activityId = "child";
		const savingDoneAction = { type: "TEST/SAVING_DONE" };
		const savingDone = vi.fn().mockReturnValue(savingDoneAction);
		const config: DataProvider.SaveConfig = {
			activityId,
			operation: "save",
			dataHolders: [dataHolderWithDescriptor(EnumeratedStringDataHolder.createDescriptor("/city"))],
			details: { updateActivityData: true, saving: { done: savingDone, failed: vi.fn() } }
		};

		const provider = createRelationshipEngineDataProvider();

		await expectSaga(provider.provideData.bind(provider), config).put(savingDoneAction).silentRun();

		expect(saveHandlerHandleSpy).not.toHaveBeenCalled();
		expect(savingDone).toHaveBeenCalledWith({});
	});

	function dataHolderWithDescriptor(descriptor: Activity.DataHolderDescriptor): Activity.DataHolder {
		return {
			descriptor,
			data: {},
			loadingState: "loaded",
			savingState: "not_saved",
			dirty: false,
			busy: false,
			slices: {}
		};
	}
});
