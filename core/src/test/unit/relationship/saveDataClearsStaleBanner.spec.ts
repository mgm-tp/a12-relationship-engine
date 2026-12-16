// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	ActivityActions,
	ActivitySelectors,
	ModelSelectors,
	type Activity,
	type DataProvider
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { DocumentProcessors } from "../../../internal/relationship/platform/document-processor.js";
import { saveData } from "../../../internal/relationship/platform/relationshipDataProvider/save.js";
import { RelationshipDataProviderSelectors } from "../../../internal/relationship/platform/relationshipDataProvider/selectors.js";
import { DefaultRequestSelectorMap } from "../../../internal/server-connectors/request-selector-map.js";
import { createDocumentModel } from "../../mocks/relationships/mocks.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";

const ACTIVITY_ID = "activity-1";

const DUC_ERROR = { errorCode: "UNIQUE_CONSTRAINT_VIOLATION", messages: [] } as unknown as Activity.Error;

const VALIDATION_ERROR: Activity.Error = { errorCode: "VALIDATION_ERROR", validationMessages: {} };

function buildConfig(): {
	config: DataProvider.SaveConfig;
	activity: Activity;
	savingDone: ReturnType<typeof vi.fn>;
	savingFailed: ReturnType<typeof vi.fn>;
} {
	const savingDone = vi.fn((result: object) => ({ type: "saving.done", payload: result }));
	const savingFailed = vi.fn((error: object) => ({ type: "saving.failed", payload: error }));
	const activityDescriptor = { model: "Facility-document", instance: "Facility-document/1" };
	const activity = createActivity({
		id: ACTIVITY_ID,
		descriptor: activityDescriptor,
		dataHolders: [
			createDataHolder({
				descriptor: activityDescriptor,
				data: { document: { modelId: "Facility-document", id: "Facility-document/1" } }
			})
		]
	});
	const config: DataProvider.SaveConfig = {
		activityId: ACTIVITY_ID,
		operation: "save",
		dataHolders: activity.dataHolders,
		details: { updateActivityData: false, saving: { done: savingDone, failed: savingFailed } }
	};

	return { config, activity, savingDone, savingFailed };
}

function stubSuccessfulSaveRequestBuilding(): void {
	vi.spyOn(ModelSelectors, "modelByName").mockReturnValue(() => createDocumentModel());
	vi.spyOn(RelationshipDataProviderSelectors, "selectModelTuple").mockReturnValue(undefined);
	vi.spyOn(DocumentProcessors, "preSave").mockImplementation((document) => document);
	vi.spyOn(Dispatcher, "rpc").mockResolvedValue([]);
}

describe("saveData — clearing a stale uniqueness-constraint banner unconditionally, before persisting", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("clears a stale DUC banner once the save succeeds", async () => {
		stubSuccessfulSaveRequestBuilding();
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);

		const { config, activity, savingDone } = buildConfig();

		const { effects } = await expectSaga(saveData, config, DefaultRequestSelectorMap)
			.withState(createGeneralStore({ activities: [activity] }).getState())
			.run();

		expect(effects.put.some((effect) => effect.payload.action.type === ActivityActions.clearError.type)).toBe(true);
		expect(savingDone).toHaveBeenCalled();
	});

	it("clears a stale DUC banner even when the save subsequently fails", async () => {
		stubSuccessfulSaveRequestBuilding();
		vi.spyOn(Dispatcher, "rpc").mockRejectedValue(new Error("DS_ERROR"));
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);

		const { config, activity, savingDone } = buildConfig();

		const { effects } = await expectSaga(saveData, config, DefaultRequestSelectorMap)
			.withState(createGeneralStore({ activities: [activity] }).getState())
			.run();

		expect(effects.put.some((effect) => effect.payload.action.type === ActivityActions.clearError.type)).toBe(true);
		expect(savingDone).not.toHaveBeenCalled();
	});

	it("does not clear an unrelated activity error on a successful save", async () => {
		stubSuccessfulSaveRequestBuilding();
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => VALIDATION_ERROR);

		const { config, activity, savingDone } = buildConfig();

		const { effects } = await expectSaga(saveData, config, DefaultRequestSelectorMap)
			.withState(createGeneralStore({ activities: [activity] }).getState())
			.run();

		expect(effects.put.some((effect) => effect.payload.action.type === ActivityActions.clearError.type)).toBe(false);
		expect(savingDone).toHaveBeenCalled();
	});
});
