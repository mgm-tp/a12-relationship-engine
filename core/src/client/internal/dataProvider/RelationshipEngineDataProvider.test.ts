// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as TypeMoq from "typemoq";
import { test, expect, describe } from "vitest";

import {
	type Activity,
	type ActivityMap,
	type DataProvider,
	type ReferencedModel,
	Activity as ActivityApi,
	NEW_INSTANCE_IDENTIFIER,
	type ActivityActionWithModelsInScenePayload
} from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineDataHolder } from "../../../store/index.js";

import { createRelationshipEngineDataProvider } from "./RelationshipEngineDataProvider.js";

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

	test("claims a leaf child with a direct form model and zero own relationship-ui models when the parent holds a changelog", () => {
		const child = childActivity();
		const activities = setupActivityMap([child, parentActivityWithChangelog()]);
		const config = mockCanHandleConfig(child.id, activities, [directFormModelRef()]);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("returns false when the child activity is a dynamic link form", () => {
		const child = childActivity({ descriptor: { model: "ChildForm", dynamicLinkForm: "true" } });
		const activities = setupActivityMap([child, parentActivityWithChangelog()]);
		const config = mockCanHandleConfig(child.id, activities, [directFormModelRef()]);

		expect(provider.canHandle(config)).toBe(false);
	});

	test("claims when a transitive relationship-ui model exists in the scene (own-RuM path)", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(child.id, activities, [
			directFormModelRef(),
			transitiveRelationshipUiModelRef()
		]);

		expect(provider.canHandle(config)).toBe(true);
	});

	test("returns false when there is no qualifying parent and no relationship-ui models", () => {
		const child = createActivity({ id: "child" });
		const activities = setupActivityMap([child]);
		const config = mockCanHandleConfig(child.id, activities, [directFormModelRef()]);

		expect(provider.canHandle(config)).toBe(false);
	});

	// Regression fence: canHandle must ignore operation and descriptor.instance, but not the holder's type.
	test.each([
		{
			label: "load claiming must never silently change",
			operation: "load" as const,
			instance: NEW_INSTANCE_IDENTIFIER,
			scenario: changelogParentScenario
		},
		{
			label: "no SAVE guard on the own-RuM path",
			operation: "save" as const,
			instance: NEW_INSTANCE_IDENTIFIER,
			scenario: ownRelationshipUiModelScenario
		},
		{
			label: "unchanged for a real identifier",
			operation: "save" as const,
			instance: "existing-instance-id",
			scenario: changelogParentScenario
		},
		{
			label: "protects the merge / create-and-link path",
			operation: "save" as const,
			instance: NEW_INSTANCE_IDENTIFIER,
			scenario: changelogParentScenario
		}
	])(
		"still claims when operation is $operation and instance is $instance ($label)",
		({ operation, instance, scenario }) => {
			const { activityId, activities, modelsInScene } = scenario(instance);
			const config = mockCanHandleConfig(activityId, activities, modelsInScene, { operation });

			expect(provider.canHandle(config)).toBe(true);
		}
	);

	// Safe to decline: DefaultDocumentHandler only loads the holder matching activity.descriptor, so RE would
	// have dropped this one anyway (e.g. a post-save @new -> real id swap).
	test("declines a holder whose descriptor carries only instance and does not match the activity's own descriptor", () => {
		const { activityId, activities, modelsInScene } = changelogParentScenario();
		const config = mockCanHandleConfig(activityId, activities, modelsInScene, {
			dataHolder: dataHolderWithInstanceOnlyDescriptor(NEW_INSTANCE_IDENTIFIER)
		});

		expect(provider.canHandle(config)).toBe(false);
	});

	function dataHolderWithInstanceOnlyDescriptor(instance: string): Activity.DataHolder {
		return {
			descriptor: { instance },
			data: {},
			loadingState: "loaded",
			savingState: "not_saved",
			dirty: false,
			busy: false,
			slices: {}
		};
	}

	function changelogParentScenario(instance?: string): CanHandleScenario {
		const child = childActivity({ descriptor: { model: "ChildForm", instance } });

		return {
			activityId: child.id,
			activities: setupActivityMap([child, parentActivityWithChangelog()]),
			modelsInScene: [directFormModelRef()]
		};
	}

	function ownRelationshipUiModelScenario(instance?: string): CanHandleScenario {
		const child = createActivity({ id: "child", descriptor: { model: "CRUD", instance } });

		return {
			activityId: child.id,
			activities: setupActivityMap([child]),
			modelsInScene: [directFormModelRef(), transitiveRelationshipUiModelRef()]
		};
	}

	function childActivity(overrides: Partial<Activity> = {}): Activity {
		return createActivity({
			id: "child",
			initiatingActivityId: "parent",
			descriptor: { model: "ChildForm" },
			...overrides
		});
	}

	function parentActivityWithChangelog(): Activity {
		const changelogDataHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
			descriptor: { type: "changelog", feature: "relationship" },
			data: { changes: [], checkpoints: [] },
			loadingState: "without",
			dirty: false,
			savingState: "not_saved",
			slices: {}
		};

		return createActivity({ id: "parent", dataHolders: [changelogDataHolder] });
	}

	function directFormModelRef(): ReferencedModel.NotLoaded {
		return { loadingState: "notLoaded", direct: true, model: { modelType: "form", name: "ChildForm" } };
	}

	function transitiveRelationshipUiModelRef(): ReferencedModel.NotLoaded {
		return { loadingState: "notLoaded", model: { modelType: "relationship-ui", name: "SomeUiModel" } };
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

interface CanHandleScenario {
	readonly activityId: string;
	readonly activities: ActivityMap;
	readonly modelsInScene: ReferencedModel.Instance[];
}
