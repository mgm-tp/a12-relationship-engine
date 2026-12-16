// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { fork } from "typed-redux-saga";
import { describe, it, expect, vi, afterEach } from "vitest";

import {
	ActivityActions,
	ActivitySelectors,
	type Activity,
	type DataProvider
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { ScdmDataHolderShape } from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { CddSelectors } from "../../../internal/cdm/cdd/redux/index.js";
import { deserializeDocumentModel } from "../../../internal/cdm/commons/modelUtils.js";
import { cddDataProvider, resolveModels } from "../../../internal/cdm/dataProvider/cddDataProvider.js";
import type { Change, DeepReadonly, DocumentGraph } from "../../../internal/documentGraph/core/index.js";
import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { createTestModels } from "../../mocks/ModelsUtil.js";
import { createLinkRef, createModelsMock } from "../../mocks/relationships/mocks.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { upperLimitError } from "../../unit/relationship/reportSaveFailure.test-helpers.js";
import { createActivity } from "../../utils/activity.js";
import Contract24Cdd from "../cdd/Contract24Cdd.json" with { type: "json" };
import contractCDM from "../testData/ContractCDM.json" with { type: "json" };
import documentGraph from "../testData/dg.json" with { type: "json" };

import { createMockSaveConfig } from "./testSetup.js";

const ACTIVITY_ID = "TEST1";
const DUC_ERROR = { errorCode: "UNIQUE_CONSTRAINT_VIOLATION", messages: [] } as unknown as Activity.Error;

const modelDescriptors = [
	{ name: "PolicyHolder", modelType: "relationship" as const },
	{ name: "CoInsurer", modelType: "relationship" as const },
	{ name: "Location", modelType: "relationship" as const },
	{ name: "PostAddress", modelType: "relationship" as const },
	{ name: "CoInsurerAdditionalFields", modelType: "document" as const },
	{ name: "BusinessPartner-document", modelType: "document" as const }
];

function buildPersistChangesFixture(
	changes: Change<DeepReadonly<DocumentGraph>>[] = [
		{
			kind: "linkDeleted" as const,
			linkId: "1",
			linkRef: createLinkRef({
				id: "1",
				docRef1: "Contract-document/24",
				role1: "contract",
				docRef2: "BusinessPartner-document/21",
				role2: "businessPartner",
				relationshipModel: "PolicyHolder"
			})
		}
	]
): { activity: Activity; saveConfig: DataProvider.SaveConfig } {
	const cdm = deserializeDocumentModel(contractCDM);

	const dgDataHolder: ScdmDataHolderShape = {
		data: {
			documentGraph: documentGraph as DeepReadonly<DocumentGraph>,
			changeLog: { changeCounter: 0, changes },
			cddState: {
				cdm,
				pendingUsages: [],
				rootDocRef: "Contract-document/24",
				cachedCdd: { cdd: Contract24Cdd, snapshotChangeCounter: 0 }
			}
		},
		descriptor: { model: "CRUD" },
		dirty: false,
		loadingState: "missing",
		savingState: "not_saved",
		slices: {}
	};

	const activity = createActivity({ id: ACTIVITY_ID, dataHolders: [dgDataHolder] });
	const saveConfig = createMockSaveConfig({ activityId: activity.id, dataHolders: activity.dataHolders });

	return { activity, saveConfig };
}

describe("StandaloneActivityHandler persistChanges — clearing a stale uniqueness-constraint banner", () => {
	const provideData = cddDataProvider.provideData.bind(cddDataProvider);

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("clears a stale DUC banner before attempting the persist, even though the save subsequently fails", async () => {
		vi.spyOn(CddSelectors, "selectModelTuple").mockReturnValue(createModelsMock());
		vi.spyOn(Dispatcher, "rpc").mockRejectedValue([upperLimitError("1")]);
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);

		const cdm = deserializeDocumentModel(contractCDM);
		const dmTask = { toPromise: () => Promise.resolve(cdm) };
		const { activity, saveConfig } = buildPersistChangesFixture();

		const { effects } = await expectSaga(provideData, saveConfig)
			.provide([
				[fork(resolveModels, activity.id), dmTask],
				[matchers.call.fn(reportLegacyRelationshipServerErrors), false]
			])
			.withState(
				createGeneralStore({
					activities: [activity],
					models: createTestModels(modelDescriptors)
				}).getState()
			)
			.run();

		expect(effects.put.some((effect) => effect.payload.action.type === ActivityActions.clearError.type)).toBe(true);
	});

	it("does not clear a stale DUC banner on a no-op save, since nothing was persisted", async () => {
		vi.spyOn(CddSelectors, "selectModelTuple").mockReturnValue(createModelsMock());
		vi.spyOn(ActivitySelectors, "error").mockReturnValue(() => DUC_ERROR);

		const cdm = deserializeDocumentModel(contractCDM);
		const dmTask = { toPromise: () => Promise.resolve(cdm) };
		const { activity, saveConfig } = buildPersistChangesFixture([]);

		const { effects } = await expectSaga(provideData, saveConfig)
			.provide([[fork(resolveModels, activity.id), dmTask]])
			.withState(
				createGeneralStore({
					activities: [activity],
					models: createTestModels(modelDescriptors)
				}).getState()
			)
			.run();

		expect(effects.put.some((effect) => effect.payload.action.type === ActivityActions.clearError.type)).toBe(false);
	});
});
