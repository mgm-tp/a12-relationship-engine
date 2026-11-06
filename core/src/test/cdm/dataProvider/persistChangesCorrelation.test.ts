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

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { dynamic } from "redux-saga-test-plan/providers.js";
import { fork } from "typed-redux-saga";
import { describe, it, expect, vi, afterAll, type MockInstance } from "vitest";

import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { ScdmDataHolderShape } from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { CddSelectors } from "../../../internal/cdm/cdd/redux/index.js";
import { deserializeDocumentModel } from "../../../internal/cdm/commons/modelUtils.js";
import { cddDataProvider, resolveModels } from "../../../internal/cdm/dataProvider/cddDataProvider.js";
import type { DeepReadonly, DocumentGraph } from "../../../internal/documentGraph/core/index.js";
import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { createTestModels } from "../../mocks/ModelsUtil.js";
import { createLinkRef, createModelsMock } from "../../mocks/relationships/mocks.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity } from "../../utils/activity.js";
import Contract24Cdd from "../cdd/Contract24Cdd.json" with { type: "json" };
import contractCDM from "../testData/ContractCDM.json" with { type: "json" };
import documentGraph from "../testData/dg.json" with { type: "json" };

import { createMockSaveConfig } from "./testSetup.js";

function upperLimitError(id: string) {
	return {
		jsonrpc: "2.0" as const,
		id,
		error: {
			code: -32024,
			message: "Upper Limit Reached",
			data: {
				description: { default: "Upper limit reached.", key: "error.link_validation.description" },
				title: { default: "Upper Limit Reached", key: "error.link_validation.title" },
				details: { code: "-32024", subsystem: "GENERIC", time: "2026-09-10T07:47:10.096+0700" },
				level: "ERROR"
			}
		}
	};
}

describe("StandaloneActivityHandler persistChanges", () => {
	const provideData = cddDataProvider.provideData.bind(cddDataProvider);
	let selectModelTupleStub: MockInstance;

	afterAll(() => {
		selectModelTupleStub.mockRestore();
	});

	it("correlates a save error against the requests actually dispatched to the server", async () => {
		selectModelTupleStub = vi.spyOn(CddSelectors, "selectModelTuple").mockReturnValue(createModelsMock());
		vi.spyOn(Dispatcher, "rpc").mockRejectedValue([upperLimitError("1")]);

		const cdm = deserializeDocumentModel(contractCDM);
		const dmTask = { toPromise: () => Promise.resolve(cdm) };
		const changes = [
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
		];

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

		const activity = createActivity({ id: "TEST1", dataHolders: [dgDataHolder] });
		const saveConfig = createMockSaveConfig({ activityId: activity.id, dataHolders: activity.dataHolders });

		const modelDescriptors = [
			{ name: "PolicyHolder", modelType: "relationship" },
			{ name: "CoInsurer", modelType: "relationship" },
			{ name: "Location", modelType: "relationship" },
			{ name: "PostAddress", modelType: "relationship" },
			{ name: "CoInsurerAdditionalFields", modelType: "document" },
			{ name: "BusinessPartner-document", modelType: "document" }
		];

		let receivedRelationshipNames: readonly string[] = [];

		await expectSaga(provideData, saveConfig)
			.provide([
				[fork(resolveModels, activity.id), dmTask],
				[
					matchers.call.fn(reportLegacyRelationshipServerErrors),
					dynamic((effect: { args: readonly [string, readonly { relationshipName: string }[]] }) => {
						receivedRelationshipNames = effect.args[1].map((e) => e.relationshipName);

						return true;
					})
				]
			])
			.withState(
				createGeneralStore({
					activities: [activity],
					models: createTestModels(modelDescriptors)
				}).getState()
			)
			.run();

		expect(receivedRelationshipNames).toEqual(["PolicyHolder"]);
	});
});
