// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineDataHolder } from "../../index.js";
import type { RelationshipEngineActions } from "../../index.js";

import { handleInitDataHolders } from "./initDataHolders.js";

interface TestInitDataHoldersPayload extends RelationshipEngineActions.Commands.InitDataHoldersPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

describe("handleInitDataHolders", () => {
	// Document Graph creation is unconditional (CDM or not, see init.ts's JSDoc) — a leaf child
	// claimed via `hasChangelogBearingParent` (utils.ts) legitimately has `instances: []`, and
	// still yields both base holders.
	test("instances: [] still yields a ChangelogDataHolder and a DocumentGraphDataHolder", () => {
		const result = handleInitDataHolders([], buildAction({ instances: [] }));

		expect(result).toHaveLength(2);
		expect(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(result[0])).toBe(true);
		expect(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(result[1])).toBe(true);
	});

	function buildAction(payload: {
		instances: RelationshipEngineActions.Commands.UiModelInstance[];
	}): Action<TestInitDataHoldersPayload> {
		return {
			type: "RelationshipEngine/Command/INIT_DATA_HOLDERS",
			payload: {
				activityId: "child",
				instances: payload.instances,
				modelsInScene: [],
				modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
			}
		};
	}
});
