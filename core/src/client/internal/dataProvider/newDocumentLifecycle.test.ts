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

import { runSaga } from "redux-saga";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import {
	LocaleSelectors,
	NEW_INSTANCE_IDENTIFIER,
	ModelSelectors as ClientModelSelectors
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, DocumentJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { Changelog, DocumentGraph } from "../../../store/index.js";
import type { RelationshipEngineDataHolder } from "../../../store/index.js";
import { DefaultRequestSelectorMapNG } from "../requestSelectorMap.js";

import { loadNonCdmDocumentGraph } from "./load/document.js";
import { handlePersistSave } from "./save/handlePersistSave.js";
import { toAddDocumentRequestId } from "./save/saveRequestBuilders.js";
import type { SaveState } from "./save/types.js";

const ACTIVITY_ID = "test-activity";
const DOC_REF = NEW_INSTANCE_IDENTIFIER;
const PERSISTED_DOC_REF = "MyDocumentModel/42";
const FORM_MODEL_NAME = "MyForm";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";
const FIELD_NAME = "myField";
const INITIAL_VALUE = "hello";

function fakeDocumentModel(): DocumentModel & { generatedCodeAccessor: object } {
	return {
		header: { id: DOCUMENT_MODEL_NAME, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: {
				id: "__root__",
				name: "__root__",
				type: "Group",
				repeatability: 1,
				elements: [{ id: FIELD_NAME, name: FIELD_NAME, type: "Field", fieldType: { type: "StringType" } }]
			} as DocumentModel.Group
		},
		generatedCodeAccessor: {}
	};
}

function fakeFormModel(): FormModel {
	return {
		header: {
			id: FORM_MODEL_NAME,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "document", reference: DOCUMENT_MODEL_NAME }]
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [],
			fieldConfiguration: {
				fieldMap: {
					[FIELD_NAME]: {
						elementRef: FIELD_NAME,
						elementPath: [{ elementName: FIELD_NAME }],
						initialValueTyped: INITIAL_VALUE
					}
				}
			},
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {},
			openNewDocumentPreProcessing: "NONE"
		}
	};
}

async function loadInitializedDocumentGraph(): Promise<DocumentGraph> {
	const state = {
		activities: {
			[ACTIVITY_ID]: { descriptor: { instance: DOC_REF, model: DOCUMENT_MODEL_NAME }, dataHolders: [] }
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: { [FORM_MODEL_NAME]: fakeFormModel(), [DOCUMENT_MODEL_NAME]: fakeDocumentModel() }
		}
	};
	const defaultDataHolder = {
		descriptor: { instance: DOC_REF, model: DOCUMENT_MODEL_NAME }
	} as unknown as Activity.DataHolder;
	const params = {
		activityId: ACTIVITY_ID,
		operation: "load",
		dataHolders: []
	} as unknown as DataProvider.ProvideDataConfig;

	const result = await runSaga(
		{ getState: () => state, dispatch: () => undefined },
		loadNonCdmDocumentGraph,
		params,
		defaultDataHolder
	).toPromise();

	return result.updates[1].data as DocumentGraph;
}

function buildSaveState(documentGraph: DocumentGraph): {
	state: object;
	saveState: Extract<SaveState, { kind: "persist" }>;
} {
	// The docAdded entry's own body is deliberately empty — real values are read from the live
	// Document Graph node at save time.
	const effectiveChanges: Changelog.DocAdded[] = [
		{ kind: "docAdded", docRef: DOC_REF, document: {}, documentModelName: DOCUMENT_MODEL_NAME }
	];
	const state = {
		activities: {
			[ACTIVITY_ID]: {
				descriptor: { instance: DOC_REF, model: DOCUMENT_MODEL_NAME },
				dataHolders: [
					{
						descriptor: { type: "document_graph", feature: "relationship" },
						loadingState: "loaded",
						data: documentGraph,
						slices: { preProcessed: false }
					} as unknown as RelationshipEngineDataHolder.DocumentGraphDataHolder
				]
			}
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: { [DOCUMENT_MODEL_NAME]: fakeDocumentModel() }
		}
	};
	const saveState: Extract<SaveState, { kind: "persist" }> = {
		kind: "persist",
		activityId: ACTIVITY_ID,
		effectiveChanges,
		changelog: { changes: effectiveChanges, checkpoints: [] }
	};

	return { state, saveState };
}

function respondToRequests(requests: unknown[]): unknown[] {
	return requests.map((request) => {
		if (DocumentJsonRpc2Request.AddJsonRpc2Request.isInstance(request)) {
			return { jsonrpc: "2.0", id: request.id, result: { docRef: PERSISTED_DOC_REF } };
		}

		throw new Error(`Unexpected request in fixture: ${JSON.stringify(request)}`);
	});
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider new-document lifecycle (A12RE-312 / A12-19216)", () => {
	afterEach(() => vi.restoreAllMocks());

	test("a __NEW__ activity's Form-Model initial value survives load and reaches the addDocument request body at save", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: "en", country: "US" }));

		const initializedGraph = await loadInitializedDocumentGraph();
		const { state, saveState } = buildSaveState(initializedGraph);

		let dispatchedRequests: unknown[] = [];
		vi.spyOn(Dispatcher, "rpc").mockImplementation((_language, requests) => {
			dispatchedRequests = requests;

			return Promise.resolve(respondToRequests(requests));
		});

		const savingDone = vi.fn((result: { instance: string }) => ({ type: "SAVE_DONE", result }));
		const params = {
			activityId: ACTIVITY_ID,
			operation: "save",
			dataHolders: [],
			details: { updateActivityData: false, saving: { done: savingDone, failed: vi.fn() } }
		} as unknown as DataProvider.SaveConfig;

		await runSaga(
			{ getState: () => state, dispatch: () => undefined },
			handlePersistSave,
			params,
			saveState,
			DefaultRequestSelectorMapNG
		).toPromise();

		const addDocumentRequest = dispatchedRequests.find(
			(request): request is DocumentJsonRpc2Request.AddJsonRpc2Request =>
				DocumentJsonRpc2Request.AddJsonRpc2Request.isInstance(request)
		);

		expect(addDocumentRequest?.id).toBe(toAddDocumentRequestId(DOC_REF));
		expect(addDocumentRequest?.params.document).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE });
		expect(savingDone).toHaveBeenCalledWith({ instance: PERSISTED_DOC_REF });
		expect(savingDone).not.toHaveBeenCalledWith({ instance: DOC_REF });
	});
});
