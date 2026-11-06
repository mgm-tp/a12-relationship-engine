/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import * as TypeMoq from "typemoq";
import { test, expect, describe } from "vitest";

import {
	type Activity,
	type ActivityMap,
	type DataProvider,
	type ReferencedModel,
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

	// Regression fence: canHandle must ignore operation and dataHolder.descriptor.instance.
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
			const { activityId, activities, modelsInScene } = scenario();
			const config = mockCanHandleConfig(activityId, activities, modelsInScene, { operation, instance });

			expect(provider.canHandle(config)).toBe(true);
		}
	);

	function changelogParentScenario(): CanHandleScenario {
		const child = childActivity();

		return {
			activityId: child.id,
			activities: setupActivityMap([child, parentActivityWithChangelog()]),
			modelsInScene: [directFormModelRef()]
		};
	}

	function ownRelationshipUiModelScenario(): CanHandleScenario {
		const child = createActivity({ id: "child" });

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
		{ operation = "load", instance }: { operation?: DataProvider.Operation; instance?: string } = {}
	): DataProvider.CanHandleConfig {
		const dataHolder =
			instance === undefined ? TypeMoq.Mock.ofType<Activity.DataHolder>().object : mockDataHolderWithInstance(instance);
		const modelGraph: ModelGraph = { documentModels: [], relationshipModels: [], composeDocumentModels: [] };
		const action: { type: string; payload: ActivityActionWithModelsInScenePayload } = {
			type: "TEST/loadDataWithModelsInScene",
			payload: { activityId, modelsInScene, modelGraph }
		};

		const canHandleConfig = TypeMoq.Mock.ofType<DataProvider.CanHandleConfig>();
		canHandleConfig.setup((x) => x.activityId).returns(() => activityId);
		canHandleConfig.setup((x) => x.activities).returns(() => activities);
		canHandleConfig.setup((x) => x.dataHolder).returns(() => dataHolder);
		canHandleConfig.setup((x) => x.operation).returns(() => operation);
		canHandleConfig.setup((x) => x.action).returns(() => action);

		return canHandleConfig.object;
	}

	function mockDataHolderWithInstance(instance: string): Activity.DataHolder {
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
});

interface CanHandleScenario {
	readonly activityId: string;
	readonly activities: ActivityMap;
	readonly modelsInScene: ReferencedModel.Instance[];
}
