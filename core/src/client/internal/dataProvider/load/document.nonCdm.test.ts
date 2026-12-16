// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { runSaga } from "redux-saga";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { ChangelogSelectors, ModelSelectors as REModelSelectors, type DocumentGraph } from "../../../../store/index.js";

import { loadNonCdmDocumentGraph } from "./document.js";

const ACTIVITY_ID = "test-activity";
const DOC_REF = "MyDocumentModel_NEW_1";
const FORM_MODEL_NAME = "MyForm";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";
const FIELD_NAME = "myField";
const INITIAL_VALUE = "hello";
const PARENT_THUMBNAILS = { "attachment-1": "https://example.test/attachment-1" };

const EMPTY_PARENT_DOCUMENT_GRAPH: DocumentGraph = {
	documents: { byDocRef: {} },
	links: { byId: {}, linkIdsByDocId: {} },
	changelogIndex: 0
};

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

function fakeFormModel(documentModelName: string = DOCUMENT_MODEL_NAME): FormModel {
	return {
		header: {
			id: FORM_MODEL_NAME,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "document", reference: documentModelName }]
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

function buildState(formModel: FormModel): object {
	return {
		activities: {
			[ACTIVITY_ID]: { descriptor: { instance: DOC_REF, model: DOCUMENT_MODEL_NAME }, dataHolders: [] }
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: { [FORM_MODEL_NAME]: formModel, [DOCUMENT_MODEL_NAME]: fakeDocumentModel() }
		}
	};
}

function loadedDocument(entry: DocumentGraph.Document | undefined): object {
	return entry?.loadingState === "loaded" ? entry.document : {};
}

function mockParentContext(thumbnails: Record<string, string> | undefined): void {
	// The seed walks the relationships the child declares through its UI models; this one declares none.
	vi.spyOn(REModelSelectors, "uiModels").mockReturnValue(() => []);
	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => ({
		changelog: { changes: [], checkpoints: [] },
		rootDocRef: "RootModel/1",
		documentGraph: EMPTY_PARENT_DOCUMENT_GRAPH,
		thumbnails
	}));
}

function run(state: object) {
	const defaultDataHolder = {
		descriptor: { instance: DOC_REF, model: DOCUMENT_MODEL_NAME }
	} as unknown as Activity.DataHolder;
	const params = {
		activityId: ACTIVITY_ID,
		operation: "load",
		dataHolders: []
	} as unknown as DataProvider.ProvideDataConfig;

	return runSaga(
		{ getState: () => state, dispatch: () => undefined },
		loadNonCdmDocumentGraph,
		params,
		defaultDataHolder
	).toPromise();
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.document — non-CDM drafting branch", () => {
	afterEach(() => vi.restoreAllMocks());

	test("emits the Form Model's initialValue in both the default data holder and the graph node", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(buildState(fakeFormModel()));
		const defaultDataHolderUpdate = result.updates[0];
		const documentGraphUpdate = result.updates[1];
		const document = defaultDataHolderUpdate.data as { document: Record<string, unknown> };
		const graph = documentGraphUpdate.data as DocumentGraph;

		expect(document.document).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE, id: DOC_REF, modelId: DOCUMENT_MODEL_NAME });
		expect(loadedDocument(graph.documents.byDocRef[DOC_REF])).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE });
		expect(loadedDocument(graph.documents.byDocRef[DOC_REF])).not.toHaveProperty("id");
	});

	test("degrades to {} without throwing when the form model targets a different document model", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(buildState(fakeFormModel("SomeOtherDocumentModel")));
		const graph = result.updates[1].data as DocumentGraph;

		expect(loadedDocument(graph.documents.byDocRef[DOC_REF])).toStrictEqual({});
	});
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.document — non-CDM seeded branch", () => {
	afterEach(() => vi.restoreAllMocks());

	test("carries the parent's resolved thumbnails into the seeded load result", async () => {
		mockParentContext(PARENT_THUMBNAILS);

		const result = await run(buildState(fakeFormModel()));

		expect(result.thumbnails).toEqual(PARENT_THUMBNAILS);
	});

	test("falls back to {} when the parent has no resolved thumbnails", async () => {
		mockParentContext(undefined);

		const result = await run(buildState(fakeFormModel()));

		expect(result.thumbnails).toStrictEqual({});
	});
});
