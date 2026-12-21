// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import assert from "node:assert";

import { describe, test } from "vitest";

import { NEW_INSTANCE_IDENTIFIER, type Model } from "@com.mgmtp.a12.client/client-core";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { toCdd } from "../../../../internal/cdm/cdd/core/adapter/toCdd.js";
import { type CddState } from "../../../../internal/cdm/cdd/core/cddState.js";
import { type CdmData, createEmptyCdmData } from "../../../../internal/cdm/cddUtils/cdmData.js";
import {
	type DeepReadonly,
	type DgChangeLog,
	type DocumentGraph
} from "../../../../internal/documentGraph/core/index.js";
import { createTestModels } from "../../../mocks/ModelsUtil.js";

describe("com.mgmtp.a12.client.extensions.cdm.cdd", () => {
	describe("cddUtils.createInitialCdmData", () => {
		test("creates the initial cdmData structure", () => {
			const testModelDescriptors: Model.Descriptor[] = [
				{
					name: "ContractCDM",
					modelType: "document"
				}
			];
			const testModels = createTestModels(testModelDescriptors);

			const cdm = testModels[0] as DocumentModel;
			const documentGraph: DeepReadonly<DocumentGraph> = {
				documents: {
					byDocRef: {
						"cddDocument/0": {
							docRef: "cddDocument/0",
							document: {},
							documentModelName: "ContractCDM",
							loadingState: "loaded"
						},
						__NEW__: {
							docRef: "__NEW__",
							document: {},
							documentModelName: "Contract-document",
							loadingState: "loaded"
						}
					}
				},
				links: {
					byId: {},
					linkIdsByDocId: {}
				}
			};
			const changeLog: DgChangeLog = {
				changeCounter: 1,
				changes: [
					{
						docRef: "__NEW__",
						kind: "docAdded"
					}
				]
			};
			const cddState: CddState = {
				cdm,
				pendingUsages: [],
				rootDocRef: NEW_INSTANCE_IDENTIFIER,
				preProcessed: false,
				cachedCdd: {
					cdd: toCdd(documentGraph, NEW_INSTANCE_IDENTIFIER, cdm.content.modelRoot)
				},
				selectedLinkId: undefined
			};
			const expected: CdmData = {
				documentGraph,
				changeLog,
				cddState
			};

			assert.deepStrictEqual(createEmptyCdmData(cdm, "Contract-document", NEW_INSTANCE_IDENTIFIER), expected);
		});
	});
});
