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
import { describe, it, expect, vi } from "vitest";

import { ModelSelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, type Query, type QueryJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Relationship } from "../../../internal/relationship/index.js";
import { DocumentProcessors } from "../../../internal/relationship/platform/document-processor.js";
import { saveData } from "../../../internal/relationship/platform/relationshipDataProvider/save.js";
import { RelationshipDataProviderSelectors } from "../../../internal/relationship/platform/relationshipDataProvider/selectors.js";
import { createLoadRequests } from "../../../internal/relationship/platform/relationshipDataProvider/server/createLoadRequests.js";
import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { DefaultRequestSelectorMap } from "../../../internal/server-connectors/request-selector-map.js";
import { createDocumentModel, createLinkRef } from "../../mocks/relationships/mocks.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";

function candidateQueryRequest(id: string): QueryJsonRpc2Request {
	return { jsonrpc: "2.0", id, method: "QUERY", params: { query: {} as Query.QueryRoot } };
}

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

describe("saveData", () => {
	const ACTIVITY_ID = "activity-1";
	const documentModelStub = createDocumentModel();

	const saving: DataProvider.SaveDataActionPayload["saving"] = {
		done: (result) => ({ type: "saving.done", payload: result }),
		failed: (result) => ({ type: "saving.failed", payload: result })
	};

	it("reports the failing link's relationship, dispatching mutation and candidate/link reload requests together", async () => {
		vi.spyOn(ModelSelectors, "modelByName").mockReturnValue(() => documentModelStub);
		vi.spyOn(RelationshipDataProviderSelectors, "selectModelTuple").mockReturnValue(undefined);
		vi.spyOn(DocumentProcessors, "preSave").mockImplementation((document) => document);
		vi.spyOn(Dispatcher, "rpc").mockRejectedValue([upperLimitError("l1")]);

		const mutation: Relationship.Mutation = {
			mutationState: "added",
			modified: false,
			relinked: false,
			link: {
				linkRef: createLinkRef({
					id: "l1",
					docRef1: "Facility-document/1",
					role1: "Facility",
					docRef2: "Room-document/2",
					role2: "Room",
					relationshipModel: "FacilityToRoom"
				}),
				document: {}
			}
		};

		const activityDescriptor = { model: "Facility-document", instance: "Facility-document/1" };
		const activity = createActivity({
			id: ACTIVITY_ID,
			descriptor: activityDescriptor,
			dataHolders: [
				createDataHolder<Relationship.Mutation[]>({
					descriptor: { feature: "relationship", type: "mutation", instanceId: "1" },
					data: [mutation]
				}),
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
			details: { updateActivityData: true, saving }
		};

		let receivedRelationshipNames: readonly string[] = [];

		await expectSaga(saveData, config, DefaultRequestSelectorMap)
			.provide([
				[
					matchers.call.fn(createLoadRequests),
					{
						candidateInstances: [],
						candidateResultDocumentModels: [],
						linkInstances: [],
						linkResultDocumentModels: [],
						candidateRequests: [
							{
								id: "c1",
								type: "candidate",
								request: candidateQueryRequest("load_candidate_c1"),
								additionalConfig: {
									relationshipModel: "FacilityToRoom",
									sourceEntity: { role: "Facility", docRef: "Facility-document/1" },
									targetRole: "Room"
								}
							}
						],
						linkRequests: []
					}
				],
				[
					matchers.call.fn(reportLegacyRelationshipServerErrors),
					dynamic((effect: { args: readonly [string, readonly { relationshipName: string }[]] }) => {
						receivedRelationshipNames = effect.args[1].map((e) => e.relationshipName);

						return true;
					})
				]
			])
			.withState(createGeneralStore({ activities: [activity] }).getState())
			.run();

		expect(receivedRelationshipNames).toEqual(["FacilityToRoom"]);

		const dispatchedIds = vi.mocked(Dispatcher.rpc).mock.calls[0][1].map((request) => request?.id);

		expect(dispatchedIds).toContain("l1");
		expect(dispatchedIds).toContain("load_candidate_c1");
	});
});
